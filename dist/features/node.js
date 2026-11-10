import { LOAD_CHECKPOINTS_EXTENSION, LOAD_KSAMPLER_EXTENSION, LOAD_LORAS_EXTENSION } from "../constants.js";
import { FeatureBase } from "./base.js";
/**
 * Extract string option choices from either:
 *  - Legacy V1 input tuple: `[["opt1", "opt2"], { ... }]`
 *  - ComfyUI V3 `COMBO` / `MultiCombo` input tuple: `["COMBO", { options: ["opt1", "opt2"], ... }]`
 *  - Bare option array: `["opt1", "opt2"]`
 */
export function extractComboOptions(spec) {
    if (!Array.isArray(spec) || spec.length === 0) {
        return [];
    }
    const head = spec[0];
    if (Array.isArray(head)) {
        return head.map(String);
    }
    if (head === "COMBO") {
        const config = spec[1];
        if (config && typeof config === "object" && Array.isArray(config.options)) {
            return config.options.map(String);
        }
        return [];
    }
    if (spec.every((item) => typeof item === "string")) {
        return spec;
    }
    return [];
}
function encodeNodeSegment(nodeName) {
    try {
        if (decodeURIComponent(nodeName) !== nodeName) {
            return nodeName;
        }
    }
    catch {
        // Malformed percent sequence -> encode safely below
    }
    return encodeURIComponent(nodeName);
}
/** Node definition introspection + model/sampler metadata helpers. */
export class NodeFeature extends FeatureBase {
    constructor(client) {
        super(client);
    }
    /**
     * Retrieves node object definitions for the graph.
     * @returns {Promise<NodeDefsResponse | null>} The node definitions.
     */
    async getNodeDefs(nodeName) {
        const route = `/object_info${nodeName ? `/${encodeNodeSegment(nodeName)}` : ""}`;
        let response;
        try {
            response = await this.client.fetchApi(route);
        }
        catch {
            return this.fetchNodeDefsViaNodeHttp(route);
        }
        if (!response.ok) {
            throw new Error(`HTTP error ${response.status}: ${response.statusText}`);
        }
        let text;
        try {
            text = await response.text();
        }
        catch {
            return this.fetchNodeDefsViaNodeHttp(route);
        }
        if (!text || text.trim().length === 0)
            return null;
        return JSON.parse(text);
    }
    /**
     * Streaming `node:http` / `node:https` fallback for very large `/object_info` payloads
     * when `fetch` fails to read the body (seen on Bun/Windows), preserving auth headers.
     */
    async fetchNodeDefsViaNodeHttp(route) {
        const fullUrl = this.client.apiURL(route);
        const isHttps = new URL(fullUrl).protocol === "https:";
        const httpLib = isHttps
            ? await import("node:https")
            : await import("node:http");
        const headers = this.client.getRequestHeaders();
        return new Promise((resolve, reject) => {
            const req = httpLib.get(fullUrl, { headers }, (res) => {
                if (res.statusCode && (res.statusCode < 200 || res.statusCode >= 300)) {
                    res.resume();
                    return reject(new Error(`HTTP error ${res.statusCode}: ${res.statusMessage ?? ""}`));
                }
                const chunks = [];
                res.setEncoding("utf-8");
                res.on("data", (chunk) => {
                    chunks.push(chunk);
                });
                res.on("end", () => {
                    const data = chunks.join("");
                    if (!data || data.trim().length === 0)
                        return resolve(null);
                    try {
                        resolve(JSON.parse(data));
                    }
                    catch (err) {
                        reject(err);
                    }
                });
            });
            req.on("error", (err) => reject(err));
            req.setTimeout(30000, () => {
                req.destroy(new Error("Request timed out"));
            });
        });
    }
    /**
     * Retrieves the checkpoints from the server.
     * @returns A promise that resolves to an array of strings representing the checkpoints.
     */
    async getCheckpoints() {
        const nodeInfo = await this.getNodeDefs(LOAD_CHECKPOINTS_EXTENSION);
        if (!nodeInfo)
            return [];
        return extractComboOptions(nodeInfo[LOAD_CHECKPOINTS_EXTENSION]?.input?.required?.ckpt_name);
    }
    /**
     * Retrieves the Loras from the node definitions.
     * @returns A Promise that resolves to an array of strings representing the Loras.
     */
    async getLoras() {
        const nodeInfo = await this.getNodeDefs(LOAD_LORAS_EXTENSION);
        if (!nodeInfo)
            return [];
        return extractComboOptions(nodeInfo[LOAD_LORAS_EXTENSION]?.input?.required?.lora_name);
    }
    /**
     * Retrieves the unets/diffusion models from the server.
     */
    async getUnets() {
        const nodeInfo = await this.getNodeDefs("UNETLoader");
        if (!nodeInfo)
            return [];
        return extractComboOptions(nodeInfo.UNETLoader?.input?.required?.unet_name);
    }
    /**
     * Retrieves the CLIP text encoders from the server.
     */
    async getClips() {
        const nodeInfo = await this.getNodeDefs("CLIPLoader");
        if (!nodeInfo)
            return [];
        return extractComboOptions(nodeInfo.CLIPLoader?.input?.required?.clip_name);
    }
    /**
     * Retrieves the VAE models from the server.
     */
    async getVaes() {
        const nodeInfo = await this.getNodeDefs("VAELoader");
        if (!nodeInfo)
            return [];
        return extractComboOptions(nodeInfo.VAELoader?.input?.required?.vae_name);
    }
    /**
     * Retrieves the sampler information.
     * @returns An object containing the sampler and scheduler information.
     */
    async getSamplerInfo() {
        const nodeInfo = await this.getNodeDefs(LOAD_KSAMPLER_EXTENSION);
        if (!nodeInfo)
            return {};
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
    async getNodeReplacements() {
        const response = await this.client.fetchApi("/node_replacements");
        if (!response.ok) {
            throw new Error(`Failed to fetch node replacements: ${response.status} ${response.statusText}`);
        }
        return response.json();
    }
}
//# sourceMappingURL=node.js.map