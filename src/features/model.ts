import { ComfyApi } from "../client.js";
import { ModelFile, ModelFolder, ModelPreviewResponse, SafetensorsMetadata } from "../types/api.js";
import { FeatureBase } from "./base.js";

/** Model browsing, safetensors metadata inspection, and preview retrieval. */
export class ModelFeature extends FeatureBase {
  constructor(client: ComfyApi) {
    super(client);
  }

  /**
   * Lists all registered model folder categories on the server (`GET /models`, e.g. `checkpoints`, `loras`, `diffusion_models`, `vae`, `text_encoders`).
   */
  async getModelTypes(): Promise<string[]> {
    const response = await this.client.fetchApi("/models");
    if (!response.ok) {
      throw new Error(`Failed to fetch model types: ${response.status} ${response.statusText}`);
    }
    return response.json() as Promise<string[]>;
  }

  /**
   * Lists all model filenames inside a specific model folder (`GET /models/{folder}`).
   * Returns an empty array if the folder does not exist (HTTP 404).
   */
  async getModelsInFolder(folder: string): Promise<string[]> {
    const response = await this.client.fetchApi(`/models/${encodeURIComponent(folder)}`);
    if (response.status === 404) {
      return [];
    }
    if (!response.ok) {
      throw new Error(`Failed to fetch models in folder '${folder}': ${response.status} ${response.statusText}`);
    }
    return response.json() as Promise<string[]>;
  }

  /**
   * Reads the `.safetensors` `__metadata__` header for a model file (`GET /view_metadata/{folder}?filename=...`).
   * Returns `null` when the file is not found, is not a `.safetensors` file, or contains no `__metadata__`.
   */
  async getModelMetadata(folder: string, filename: string): Promise<SafetensorsMetadata | null> {
    const params = new URLSearchParams({ filename });
    const response = await this.client.fetchApi(`/view_metadata/${encodeURIComponent(folder)}?${params}`);
    if (response.status === 404) {
      return null;
    }
    if (!response.ok) {
      throw new Error(`Failed to fetch model metadata: ${response.status} ${response.statusText}`);
    }
    return response.json() as Promise<SafetensorsMetadata>;
  }

  /**
   * Retrieves a list of all available model folders (`GET /experiment/models`).
   * @experimental API that may change in future versions
   * @returns A promise that resolves to an array of ModelFolder objects.
   */
  async getModelFolders(): Promise<ModelFolder[]> {
    const response = await this.client.fetchApi("/experiment/models");
    if (!response.ok) {
      throw new Error(`Failed to fetch model folders: ${response.status} ${response.statusText}`);
    }
    return response.json() as Promise<ModelFolder[]>;
  }

  /**
   * Retrieves a list of all model files with file metadata in a specific folder (`GET /experiment/models/{folder}`).
   * @experimental API that may change in future versions
   * @param folder - The name of the model folder.
   * @returns A promise that resolves to an array of ModelFile objects.
   */
  async getModelFiles(folder: string): Promise<ModelFile[]> {
    const response = await this.client.fetchApi(`/experiment/models/${encodeURIComponent(folder)}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch model files: ${response.status} ${response.statusText}`);
    }
    return response.json() as Promise<ModelFile[]>;
  }

  /**
   * Retrieves a preview image for a specific model file.
   * @experimental API that may change in future versions
   * @param folder - The name of the model folder.
   * @param pathIndex - The index of the folder path where the file is stored.
   * @param filename - The name of the model file.
   * @returns A promise that resolves to a ModelPreviewResponse object containing the preview image data.
   */
  async getModelPreview(folder: string, pathIndex: number, filename: string): Promise<ModelPreviewResponse> {
    const response = await this.client.fetchApi(
      `/experiment/models/preview/${encodeURIComponent(folder)}/${pathIndex}/${encodeURIComponent(filename)}`
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch model preview: ${response.status} ${response.statusText}`);
    }

    const contentType = response.headers.get("content-type") || "image/webp";
    const body = await response.arrayBuffer();

    return {
      body,
      contentType
    };
  }

  /**
   * Creates a URL for a model preview image.
   * @experimental API that may change in future versions
   * @param folder - The name of the model folder.
   * @param pathIndex - The index of the folder path where the file is stored.
   * @param filename - The name of the model file.
   * @returns The URL string for the model preview.
   */
  getModelPreviewUrl(folder: string, pathIndex: number, filename: string): string {
    return this.client.apiURL(
      `/experiment/models/preview/${encodeURIComponent(folder)}/${pathIndex}/${encodeURIComponent(filename)}`
    );
  }
}
