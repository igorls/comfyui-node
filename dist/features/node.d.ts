import { ComfyApi } from "../client.js";
import { NodeDefsResponse, NodeReplacementsResponse } from "../types/api.js";
import { FeatureBase } from "./base.js";
/**
 * Extract string option choices from either:
 *  - Legacy V1 input tuple: `[["opt1", "opt2"], { ... }]`
 *  - ComfyUI V3 `COMBO` / `MultiCombo` input tuple: `["COMBO", { options: ["opt1", "opt2"], ... }]`
 *  - Bare option array: `["opt1", "opt2"]`
 */
export declare function extractComboOptions(spec: unknown): string[];
/** Node definition introspection + model/sampler metadata helpers. */
export declare class NodeFeature extends FeatureBase {
    constructor(client: ComfyApi);
    /**
     * Retrieves node object definitions for the graph.
     * @returns {Promise<NodeDefsResponse | null>} The node definitions.
     */
    getNodeDefs(nodeName?: string): Promise<NodeDefsResponse | null>;
    /**
     * Streaming `node:http` / `node:https` fallback for very large `/object_info` payloads
     * when `fetch` fails to read the body (seen on Bun/Windows), preserving auth headers.
     */
    private fetchNodeDefsViaNodeHttp;
    /**
     * Retrieves the checkpoints from the server.
     * @returns A promise that resolves to an array of strings representing the checkpoints.
     */
    getCheckpoints(): Promise<string[]>;
    /**
     * Retrieves the Loras from the node definitions.
     * @returns A Promise that resolves to an array of strings representing the Loras.
     */
    getLoras(): Promise<string[]>;
    /**
     * Retrieves the unets/diffusion models from the server.
     */
    getUnets(): Promise<string[]>;
    /**
     * Retrieves the CLIP text encoders from the server.
     */
    getClips(): Promise<string[]>;
    /**
     * Retrieves the VAE models from the server.
     */
    getVaes(): Promise<string[]>;
    /**
     * Retrieves the sampler information.
     * @returns An object containing the sampler and scheduler information.
     */
    getSamplerInfo(): Promise<{
        sampler?: string[];
        scheduler?: string[];
    }>;
    /**
     * Retrieves registered node replacement mappings (`GET /node_replacements`, ComfyUI v0.40+).
     */
    getNodeReplacements(): Promise<NodeReplacementsResponse>;
}
//# sourceMappingURL=node.d.ts.map