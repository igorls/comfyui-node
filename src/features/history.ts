import { ComfyApi } from "../client.js";
import { HistoryEntry, HistoryManageResponse, HistoryResponse } from "../types/api.js";
import { FeatureBase } from "./base.js";

/** Access and manage execution history entries (summary, individual, delete, clear). */
export class HistoryFeature extends FeatureBase {
  constructor(client: ComfyApi) {
    super(client);
  }

  /**
   * Retrieves the prompt execution history.
   * @param {number} [maxItems=200] The maximum number of items to retrieve.
   * @param {number} [offset] Optional pagination offset supported by ComfyUI `/history`.
   * @returns {Promise<HistoryResponse>} The prompt execution history.
   */
  async getHistories(maxItems: number = 200, offset?: number): Promise<HistoryResponse> {
    const query = offset !== undefined ? `max_items=${maxItems}&offset=${offset}` : `max_items=${maxItems}`;
    const response = await this.client.fetchApi(`/history?${query}`);
    return response.json() as Promise<HistoryResponse>;
  }

  /** Fetch a specific history entry by prompt id. */
  async getHistory(promptId: string): Promise<HistoryEntry | undefined> {
    const response = await this.client.fetchApi(`/history/${encodeURIComponent(promptId)}`);
    const history: HistoryResponse = await response.json();
    return history[promptId];
  }

  /**
   * Delete one or more history items by prompt id (`POST /history`).
   */
  async deleteHistory(promptIds: string | string[]): Promise<HistoryManageResponse> {
    const ids = Array.isArray(promptIds) ? promptIds : [promptIds];
    const response = await this.client.fetchApi("/history", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ delete: ids })
    });

    if (!response.ok) {
      throw new Error(`Failed to delete history entries: ${response.status} ${response.statusText}`);
    }

    return { deleted: ids };
  }

  /**
   * Clear all execution history entries on the server (`POST /history`).
   */
  async clearHistory(): Promise<HistoryManageResponse> {
    const response = await this.client.fetchApi("/history", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ clear: true })
    });

    if (!response.ok) {
      throw new Error(`Failed to clear history: ${response.status} ${response.statusText}`);
    }

    return { cleared: true };
  }
}
