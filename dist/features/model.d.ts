import { ComfyApi } from "../client.js";
import { ModelFile, ModelFolder, ModelPreviewResponse, SafetensorsMetadata } from "../types/api.js";
import { FeatureBase } from "./base.js";
/** Model browsing, safetensors metadata inspection, and preview retrieval. */
export declare class ModelFeature extends FeatureBase {
    constructor(client: ComfyApi);
    /**
     * Lists all registered model folder categories on the server (`GET /models`, e.g. `checkpoints`, `loras`, `diffusion_models`, `vae`, `text_encoders`).
     */
    getModelTypes(): Promise<string[]>;
    /**
     * Lists all model filenames inside a specific model folder (`GET /models/{folder}`).
     * Returns an empty array if the folder does not exist (HTTP 404).
     */
    getModelsInFolder(folder: string): Promise<string[]>;
    /**
     * Reads the `.safetensors` `__metadata__` header for a model file (`GET /view_metadata/{folder}?filename=...`).
     * Returns `null` when the file is not found, is not a `.safetensors` file, or contains no `__metadata__`.
     */
    getModelMetadata(folder: string, filename: string): Promise<SafetensorsMetadata | null>;
    /**
     * Retrieves a list of all available model folders (`GET /experiment/models`).
     * @experimental API that may change in future versions
     * @returns A promise that resolves to an array of ModelFolder objects.
     */
    getModelFolders(): Promise<ModelFolder[]>;
    /**
     * Retrieves a list of all model files with file metadata in a specific folder (`GET /experiment/models/{folder}`).
     * @experimental API that may change in future versions
     * @param folder - The name of the model folder.
     * @returns A promise that resolves to an array of ModelFile objects.
     */
    getModelFiles(folder: string): Promise<ModelFile[]>;
    /**
     * Retrieves a preview image for a specific model file.
     * @experimental API that may change in future versions
     * @param folder - The name of the model folder.
     * @param pathIndex - The index of the folder path where the file is stored.
     * @param filename - The name of the model file.
     * @returns A promise that resolves to a ModelPreviewResponse object containing the preview image data.
     */
    getModelPreview(folder: string, pathIndex: number, filename: string): Promise<ModelPreviewResponse>;
    /**
     * Creates a URL for a model preview image.
     * @experimental API that may change in future versions
     * @param folder - The name of the model folder.
     * @param pathIndex - The index of the folder path where the file is stored.
     * @param filename - The name of the model file.
     * @returns The URL string for the model preview.
     */
    getModelPreviewUrl(folder: string, pathIndex: number, filename: string): string;
}
//# sourceMappingURL=model.d.ts.map