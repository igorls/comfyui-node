import { FeatureBase } from "./base.js";
/** Miscellaneous & graph discovery endpoints (extensions, embeddings, subgraphs, workflow templates, i18n). */
export class MiscFeature extends FeatureBase {
    constructor(client) {
        super(client);
    }
    /**
     * Retrieves a list of extension URLs.
     * @returns {Promise<string[]>} A list of extension URLs.
     */
    async getExtensions() {
        const response = await this.client.fetchApi("/extensions");
        return response.json();
    }
    /**
     * Retrieves a list of embedding names.
     * @returns {Promise<string[]>} A list of embedding names.
     */
    async getEmbeddings() {
        let results = undefined;
        try {
            const response = await this.client.fetchApi("/api/embeddings?page_size=100");
            if (response.ok) {
                const data = (await response.json());
                if (Array.isArray(data)) {
                    results = data.map(String);
                }
                else if (data && Array.isArray(data.items)) {
                    results = data.items.map((model) => String(model.model_name));
                }
            }
        }
        catch (error) {
            console.error("[ComfyUI] Error fetching embeddings:", error);
        }
        if (!results) {
            // Fallback to the legacy format
            try {
                const response = await this.client.fetchApi("/embeddings");
                if (response.ok) {
                    return (await response.json());
                }
            }
            catch (e) {
                console.error("[ComfyUI] Error fetching embeddings:", e);
            }
        }
        return results ?? [];
    }
    /**
     * Lists all global subgraphs from blueprints and custom nodes (`GET /global_subgraphs`).
     */
    async getGlobalSubgraphs() {
        const response = await this.client.fetchApi("/global_subgraphs");
        if (!response.ok) {
            throw new Error(`Failed to fetch global subgraphs: ${response.status} ${response.statusText}`);
        }
        return response.json();
    }
    /**
     * Retrieves a single global subgraph definition including its serialized JSON `data` (`GET /global_subgraphs/{id}`).
     */
    async getGlobalSubgraph(id) {
        const response = await this.client.fetchApi(`/global_subgraphs/${encodeURIComponent(id)}`);
        if (response.status === 404) {
            return null;
        }
        const body = (await response.json());
        if (!response.ok) {
            throw new Error(`Failed to fetch global subgraph '${id}': ${response.status} ${response.statusText}`);
        }
        return body;
    }
    /**
     * Retrieves the map of custom node packages to their bundled example workflow template names (`GET /workflow_templates`).
     */
    async getWorkflowTemplates() {
        const response = await this.client.fetchApi("/workflow_templates");
        if (!response.ok) {
            throw new Error(`Failed to fetch workflow templates: ${response.status} ${response.statusText}`);
        }
        return response.json();
    }
    /**
     * Builds the URL to download a specific custom-node workflow template JSON file (`/api/workflow_templates/{moduleName}/{templateName}.json`).
     */
    getWorkflowTemplateUrl(moduleName, templateName) {
        const normalizedFile = templateName.endsWith(".json") ? templateName : `${templateName}.json`;
        return this.client.apiURL(`/api/workflow_templates/${encodeURIComponent(moduleName)}/${encodeURIComponent(normalizedFile)}`);
    }
    /**
     * Retrieves custom-node locale translations (`GET /i18n`).
     */
    async getI18n() {
        const response = await this.client.fetchApi("/i18n");
        if (!response.ok) {
            throw new Error(`Failed to fetch i18n translations: ${response.status} ${response.statusText}`);
        }
        return response.json();
    }
}
//# sourceMappingURL=misc.js.map