import { ComfyApi } from "../client.js";
import { NodeDefsResponse, NodeReplacementsResponse } from "../types/api.js";
import { LOAD_CHECKPOINTS_EXTENSION, LOAD_KSAMPLER_EXTENSION, LOAD_LORAS_EXTENSION } from "../constants.js";
import { FeatureBase } from "./base.js";

/**
 * Extract string option choices from either:
 *  - Legacy V1 input tuple: `[["opt1", "opt2"], { ... }]`
 *  - ComfyUI V3 `COMBO` / `MultiCombo` input tuple: `["COMBO", { options: ["opt1", "opt2"], ... }]`
 *  - Bare option array: `["opt1", "opt2"]`
 */
export function extractComboOptions(spec: unknown): string[] {
  if (!Array.isArray(spec) || spec.length === 0) {
    return [];
  }

  const head = spec[0];
  if (Array.isArray(head)) {
    return head.map(String);
  }

  if (head === "COMBO") {
    const config = spec[1];
    if (config && typeof config === "object" && Array.isArray((config as Record<string, unknown>).options)) {
      return ((config as Record<string, unknown>).options as unknown[]).map(String);
    }
    return [];
  }

  if (spec.every((item) => typeof item === "string")) {
    return spec as string[];
  }

  return [];
}

function encodeNodeSegment(nodeName: string): string {
  try {
    if (decodeURIComponent(nodeName) !== nodeName) {
      return nodeName;
    }
  } catch {
    // Malformed percent sequence -> encode safely below
  }
  return encodeURIComponent(nodeName);
}

/** Node definition introspection + model/sampler metadata helpers. */
export class NodeFeature extends FeatureBase {
  constructor(client: ComfyApi) {
    super(client);
  }

  /**
   * Retrieves node object definitions for the graph.
   * @returns {Promise<NodeDefsResponse | null>} The node definitions.
   */
  async getNodeDefs(nodeName?: string): Promise<NodeDefsResponse | null> {
    const route = `/object_info${nodeName ? `/${encodeNodeSegment(nodeName)}` : ""}`;
    let response: Response;
    try {
      response = await this.client.fetchApi(route);
    } catch {
      return this.fetchNodeDefsViaNodeHttp(route);
    }

    if (!response.ok) {
      throw new Error(`HTTP error ${response.status}: ${response.statusText}`);
    }

    let text: string;
    try {
      text = await response.text();
    } catch {
      return this.fetchNodeDefsViaNodeHttp(route);
    }

    if (!text || text.trim().length === 0) return null;
    return JSON.parse(text) as NodeDefsResponse;
  }

  /**
   * Streaming `node:http` / `node:https` fallback for very large `/object_info` payloads
   * when `fetch` fails to read the body (seen on Bun/Windows), preserving auth headers.
   */
  private async fetchNodeDefsViaNodeHttp(route: string): Promise<NodeDefsResponse | null> {
    const fullUrl = this.client.apiURL(route);
    const isHttps = new URL(fullUrl).protocol === "https:";
    const httpLib: { get: typeof import("node:http").get } = isHttps
      ? await import("node:https")
      : await import("node:http");
    const headers = this.client.getRequestHeaders();

    return new Promise<NodeDefsResponse | null>((resolve, reject) => {
      const req = httpLib.get(fullUrl, { headers }, (res) => {
        if (res.statusCode && (res.statusCode < 200 || res.statusCode >= 300)) {
          res.resume();
          return reject(new Error(`HTTP error ${res.statusCode}: ${res.statusMessage ?? ""}`));
        }
        const chunks: string[] = [];
        res.setEncoding("utf-8");
        res.on("data", (chunk: string) => {
          chunks.push(chunk);
        });
        res.on("end", () => {
          const data = chunks.join("");
          if (!data || data.trim().length === 0) return resolve(null);
          try {
            resolve(JSON.parse(data) as NodeDefsResponse);
          } catch (err) {
            reject(err);
          }
        });
      });

      req.on("error", (err: Error) => reject(err));
      req.setTimeout(30000, () => {
        req.destroy(new Error("Request timed out"));
      });
    });
  }

  /**
   * Retrieves the checkpoints from the server.
   * @returns A promise that resolves to an array of strings representing the checkpoints.
   */
  async getCheckpoints(): Promise<string[]> {
    const nodeInfo = await this.getNodeDefs(LOAD_CHECKPOINTS_EXTENSION);
    if (!nodeInfo) return [];
    return extractComboOptions(nodeInfo[LOAD_CHECKPOINTS_EXTENSION]?.input?.required?.ckpt_name);
  }

  /**
   * Retrieves the Loras from the node definitions.
   * @returns A Promise that resolves to an array of strings representing the Loras.
   */
  async getLoras(): Promise<string[]> {
    const nodeInfo = await this.getNodeDefs(LOAD_LORAS_EXTENSION);
    if (!nodeInfo) return [];
    return extractComboOptions(nodeInfo[LOAD_LORAS_EXTENSION]?.input?.required?.lora_name);
  }

  /**
   * Retrieves the unets/diffusion models from the server.
   */
  async getUnets(): Promise<string[]> {
    const nodeInfo = await this.getNodeDefs("UNETLoader");
    if (!nodeInfo) return [];
    return extractComboOptions(nodeInfo.UNETLoader?.input?.required?.unet_name);
  }

  /**
   * Retrieves the CLIP text encoders from the server.
   */
  async getClips(): Promise<string[]> {
    const nodeInfo = await this.getNodeDefs("CLIPLoader");
    if (!nodeInfo) return [];
    return extractComboOptions(nodeInfo.CLIPLoader?.input?.required?.clip_name);
  }

  /**
   * Retrieves the VAE models from the server.
   */
  async getVaes(): Promise<string[]> {
    const nodeInfo = await this.getNodeDefs("VAELoader");
    if (!nodeInfo) return [];
    return extractComboOptions(nodeInfo.VAELoader?.input?.required?.vae_name);
  }

  /**
   * Retrieves the sampler information.
   * @returns An object containing the sampler and scheduler information.
   */
  async getSamplerInfo(): Promise<{ sampler?: string[]; scheduler?: string[] }> {
    const nodeInfo = await this.getNodeDefs(LOAD_KSAMPLER_EXTENSION);
    if (!nodeInfo) return {};
    const sampler = extractComboOptions(nodeInfo[LOAD_KSAMPLER_EXTENSION]?.input?.required?.sampler_name);
    const scheduler = extractComboOptions(nodeInfo[LOAD_KSAMPLER_EXTENSION]?.input?.required?.scheduler);
    return {
      sampler,
      scheduler
    };
  }

  /**
   * Retrieves registered node replacement mappings (`GET /node_replacements`, ComfyUI v0.40+).
   */
  async getNodeReplacements(): Promise<NodeReplacementsResponse> {
    const response = await this.client.fetchApi("/node_replacements");
    if (!response.ok) {
      throw new Error(`Failed to fetch node replacements: ${response.status} ${response.statusText}`);
    }
    return response.json() as Promise<NodeReplacementsResponse>;
  }
}
