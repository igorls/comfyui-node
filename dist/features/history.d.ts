import { ComfyApi } from "../client.js";
import { HistoryEntry, HistoryManageResponse, HistoryResponse } from "../types/api.js";
import { FeatureBase } from "./base.js";
/** Access and manage execution history entries (summary, individual, delete, clear). */
export declare class HistoryFeature extends FeatureBase {
    constructor(client: ComfyApi);
    /**
     * Retrieves the prompt execution history.
     * @param {number} [maxItems=200] The maximum number of items to retrieve.
     * @param {number} [offset] Optional pagination offset supported by ComfyUI `/history`.
     * @returns {Promise<HistoryResponse>} The prompt execution history.
     */
    getHistories(maxItems?: number, offset?: number): Promise<HistoryResponse>;
    /** Fetch a specific history entry by prompt id. */
    getHistory(promptId: string): Promise<HistoryEntry | undefined>;
    /**
     * Delete one or more history items by prompt id (`POST /history`).
     */
    deleteHistory(promptIds: string | string[]): Promise<HistoryManageResponse>;
    /**
     * Clear all execution history entries on the server (`POST /history`).
     */
    clearHistory(): Promise<HistoryManageResponse>;
}
//# sourceMappingURL=history.d.ts.map