import { FeatureBase } from "./base.js";
/** Assets API helpers (`/api/assets` & `/api/tags`, ComfyUI v0.44+ and Comfy Cloud). */
export class AssetsFeature extends FeatureBase {
    constructor(client) {
        super(client);
    }
    async checkSupported() {
        try {
            const response = await this.client.fetchApi("/api/assets?limit=1");
            this.isSupported = response.ok;
            return this.isSupported;
        }
        catch {
            this.isSupported = false;
            return false;
        }
    }
    async listAssets(options = {}) {
        const params = new URLSearchParams();
        if (options.tags_all?.length) {
            setCsv(params, "tags_all", options.tags_all);
        }
        else {
            setCsv(params, "include_tags", options.include_tags);
        }
        setCsv(params, "tags_any", options.tags_any);
        if (options.tags_none?.length) {
            setCsv(params, "tags_none", options.tags_none);
        }
        else {
            setCsv(params, "exclude_tags", options.exclude_tags);
        }
        if (options.name_contains)
            params.set("name_contains", options.name_contains);
        if (options.limit !== undefined)
            params.set("limit", String(options.limit));
        if (options.offset !== undefined)
            params.set("offset", String(options.offset));
        const afterCursor = options.after ?? options.cursor;
        if (afterCursor)
            params.set("after", afterCursor);
        if (options.sort)
            params.set("sort", options.sort);
        if (options.order)
            params.set("order", options.order);
        if (options.include_public !== undefined)
            params.set("include_public", String(options.include_public));
        const query = params.toString();
        const response = await this.client.fetchApi(query ? `/api/assets?${query}` : "/api/assets");
        return readJsonOrThrow(response, "Failed to list assets");
    }
    async getAsset(id) {
        const response = await this.client.fetchApi(`/api/assets/${encodeURIComponent(id)}`);
        if (response.status === 404) {
            return null;
        }
        return readJsonOrThrow(response, "Failed to fetch asset");
    }
    /**
     * Check whether an asset with the given canonical BLAKE3 hash (`blake3:<hex>`) already exists (`HEAD /api/assets/hash/{hash}`).
     */
    async assetExistsByHash(hash) {
        const normalized = hash.trim().toLowerCase();
        const response = await this.client.fetchApi(`/api/assets/hash/${encodeURIComponent(normalized)}`, {
            method: "HEAD"
        });
        if (response.status === 404) {
            return false;
        }
        if (!response.ok) {
            throw new Error(`Failed to check asset hash: ${response.status} ${response.statusText}`);
        }
        return true;
    }
    /**
     * Build the content download URL for an asset (`GET /api/assets/{id}/content`).
     */
    getAssetContentUrl(id, options) {
        const disposition = options?.disposition;
        const suffix = disposition ? `?disposition=${encodeURIComponent(disposition)}` : "";
        return this.client.apiURL(`/api/assets/${encodeURIComponent(id)}/content${suffix}`);
    }
    /**
     * Download the raw content bytes of an asset (`GET /api/assets/{id}/content`).
     */
    async downloadAsset(id, options) {
        const disposition = options?.disposition;
        const suffix = disposition ? `?disposition=${encodeURIComponent(disposition)}` : "";
        const response = await this.client.fetchApi(`/api/assets/${encodeURIComponent(id)}/content${suffix}`);
        if (!response.ok) {
            const error = await response.json().catch(() => ({ error: "Unknown error" }));
            throw new Error(`Failed to download asset: ${extractAssetErrorMessage(error, response.statusText)}`);
        }
        const contentType = response.headers.get("content-type") || "application/octet-stream";
        const dispositionHeader = response.headers.get("content-disposition") || "";
        const filename = parseContentDispositionFilename(dispositionHeader);
        const blob = await response.blob();
        return { blob, contentType, filename };
    }
    async uploadAsset(file, fileName, options = {}) {
        const formData = new FormData();
        const fileBlob = Buffer.isBuffer(file) ? new Blob([new Uint8Array(file)]) : file;
        formData.append("file", fileBlob, options.name ?? fileName);
        for (const tag of options.tags ?? []) {
            formData.append("tags", tag);
        }
        if (options.id)
            formData.append("id", options.id);
        if (options.hash)
            formData.append("hash", options.hash);
        if (options.preview_id)
            formData.append("preview_id", options.preview_id);
        if (options.name)
            formData.append("name", options.name);
        if (options.mime_type)
            formData.append("mime_type", options.mime_type);
        if (options.user_metadata) {
            formData.append("user_metadata", typeof options.user_metadata === "string" ? options.user_metadata : JSON.stringify(options.user_metadata));
        }
        const response = await this.client.fetchApi("/api/assets", {
            method: "POST",
            body: formData
        });
        return readJsonOrThrow(response, "Failed to upload asset");
    }
    async createAssetFromHash(options) {
        const response = await this.client.fetchApi("/api/assets/from-hash", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(options)
        });
        return readJsonOrThrow(response, "Failed to create asset reference");
    }
    async updateAsset(id, update) {
        const response = await this.client.fetchApi(`/api/assets/${encodeURIComponent(id)}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(update)
        });
        return readJsonOrThrow(response, "Failed to update asset");
    }
    async deleteAsset(id, options) {
        const deleteContent = typeof options === "boolean" ? options : options?.delete_content;
        const query = deleteContent !== undefined ? `?delete_content=${String(deleteContent)}` : "";
        const response = await this.client.fetchApi(`/api/assets/${encodeURIComponent(id)}${query}`, {
            method: "DELETE"
        });
        if (!response.ok && response.status !== 204) {
            const error = await response.json().catch(() => ({ error: "Unknown error" }));
            throw new Error(`Failed to delete asset: ${extractAssetErrorMessage(error, response.statusText)}`);
        }
    }
    async addTags(id, tags) {
        return this.modifyTags(id, tags, "POST", "Failed to add asset tags");
    }
    async removeTags(id, tags) {
        return this.modifyTags(id, tags, "DELETE", "Failed to remove asset tags");
    }
    /**
     * List known asset tags with usage counts (`GET /api/tags`).
     */
    async listTags(options = {}) {
        const params = new URLSearchParams();
        if (options.prefix)
            params.set("prefix", options.prefix);
        if (options.limit !== undefined)
            params.set("limit", String(options.limit));
        if (options.offset !== undefined)
            params.set("offset", String(options.offset));
        if (options.order)
            params.set("order", options.order);
        if (options.include_zero !== undefined)
            params.set("include_zero", String(options.include_zero));
        const query = params.toString();
        const response = await this.client.fetchApi(query ? `/api/tags?${query}` : "/api/tags");
        return readJsonOrThrow(response, "Failed to list tags");
    }
    /**
     * Get tag histogram counts for filtered assets (`GET /api/assets/tags/refine`).
     */
    async refineTags(options = {}) {
        const params = new URLSearchParams();
        if (options.tags_all?.length) {
            setCsv(params, "tags_all", options.tags_all);
        }
        else {
            setCsv(params, "include_tags", options.include_tags);
        }
        setCsv(params, "tags_any", options.tags_any);
        if (options.tags_none?.length) {
            setCsv(params, "tags_none", options.tags_none);
        }
        else {
            setCsv(params, "exclude_tags", options.exclude_tags);
        }
        if (options.name_contains)
            params.set("name_contains", options.name_contains);
        if (options.limit !== undefined)
            params.set("limit", String(options.limit));
        const query = params.toString();
        const response = await this.client.fetchApi(query ? `/api/assets/tags/refine?${query}` : "/api/assets/tags/refine");
        return readJsonOrThrow(response, "Failed to refine tags");
    }
    /**
     * Trigger asset seeding/scanning across roots (`POST /api/assets/seed`).
     */
    async seedAssets(options = {}) {
        const query = options.wait ? "?wait=true" : "";
        const body = options.roots ? { roots: options.roots } : {};
        const response = await this.client.fetchApi(`/api/assets/seed${query}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(body)
        });
        if (response.status === 409) {
            return (await response.json().catch(() => ({ status: "already_running" })));
        }
        return readJsonOrThrow(response, "Failed to seed assets");
    }
    /**
     * Retrieve current asset scan/seed status (`GET /api/assets/seed/status`).
     */
    async getSeedStatus() {
        const response = await this.client.fetchApi("/api/assets/seed/status");
        return readJsonOrThrow(response, "Failed to fetch seed status");
    }
    /**
     * Cancel an in-progress asset scan (`POST /api/assets/seed/cancel`).
     */
    async cancelSeed() {
        const response = await this.client.fetchApi("/api/assets/seed/cancel", {
            method: "POST"
        });
        return readJsonOrThrow(response, "Failed to cancel asset scan");
    }
    /**
     * Soft-mark assets outside known roots as missing (`POST /api/assets/prune`).
     */
    async pruneAssets() {
        const response = await this.client.fetchApi("/api/assets/prune", {
            method: "POST"
        });
        if (response.status === 409) {
            return (await response.json().catch(() => ({ status: "scan_running", marked: 0 })));
        }
        return readJsonOrThrow(response, "Failed to prune assets");
    }
    async modifyTags(id, tags, method, errorMessage) {
        const response = await this.client.fetchApi(`/api/assets/${encodeURIComponent(id)}/tags`, {
            method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ tags })
        });
        return readJsonOrThrow(response, errorMessage);
    }
}
function setCsv(params, key, values) {
    if (values?.length) {
        params.set(key, values.join(","));
    }
}
function extractAssetErrorMessage(payload, fallback) {
    if (!payload || typeof payload !== "object")
        return fallback;
    const obj = payload;
    if (typeof obj.error === "string" && obj.error)
        return obj.error;
    if (obj.error && typeof obj.error === "object") {
        const nested = obj.error;
        if (typeof nested.message === "string" && nested.message)
            return nested.message;
        if (typeof nested.code === "string" && nested.code)
            return nested.code;
    }
    if (typeof obj.message === "string" && obj.message)
        return obj.message;
    return fallback;
}
function parseContentDispositionFilename(disposition) {
    if (!disposition)
        return undefined;
    const utf8Match = disposition.match(/filename\*=UTF-8''([^;\s]+)/i);
    if (utf8Match?.[1]) {
        try {
            return decodeURIComponent(utf8Match[1]);
        }
        catch {
            return utf8Match[1];
        }
    }
    const plainMatch = disposition.match(/filename="?([^";]+)"?/i);
    return plainMatch?.[1];
}
async function readJsonOrThrow(response, message) {
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(`${message}: ${extractAssetErrorMessage(error, response.statusText)}`);
    }
    return response.json();
}
//# sourceMappingURL=assets.js.map