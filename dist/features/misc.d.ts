import { ComfyApi } from "../client.js";
import { GlobalSubgraphSummary, GlobalSubgraphsResponse, WorkflowTemplatesResponse } from "../types/api.js";
import { FeatureBase } from "./base.js";
/** Miscellaneous & graph discovery endpoints (extensions, embeddings, subgraphs, workflow templates, i18n). */
export declare class MiscFeature extends FeatureBase {
    constructor(client: ComfyApi);
    /**
     * Retrieves a list of extension URLs.
     * @returns {Promise<string[]>} A list of extension URLs.
     */
    getExtensions(): Promise<string[]>;
    /**
     * Retrieves a list of embedding names.
     * @returns {Promise<string[]>} A list of embedding names.
     */
    getEmbeddings(): Promise<string[]>;
    /**
     * Lists all global subgraphs from blueprints and custom nodes (`GET /global_subgraphs`).
     */
    getGlobalSubgraphs(): Promise<GlobalSubgraphsResponse>;
    /**
     * Retrieves a single global subgraph definition including its serialized JSON `data` (`GET /global_subgraphs/{id}`).
     */
    getGlobalSubgraph(id: string): Promise<GlobalSubgraphSummary | null>;
    /**
     * Retrieves the map of custom node packages to their bundled example workflow template names (`GET /workflow_templates`).
     */
    getWorkflowTemplates(): Promise<WorkflowTemplatesResponse>;
    /**
     * Builds the URL to download a specific custom-node workflow template JSON file (`/api/workflow_templates/{moduleName}/{templateName}.json`).
     */
    getWorkflowTemplateUrl(moduleName: string, templateName: string): string;
    /**
     * Retrieves custom-node locale translations (`GET /i18n`).
     */
    getI18n(): Promise<Record<string, Record<string, unknown>>>;
}
//# sourceMappingURL=misc.d.ts.map