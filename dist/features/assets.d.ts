import { ComfyApi } from "../client.js";
import { Asset, AssetContentResponse, AssetCreated, AssetDownloadOptions, AssetUpdate, AssetUpdated, CreateAssetFromHashOptions, ListAssetsOptions, ListAssetsResponse, ListTagsOptions, ListTagsResponse, PruneAssetsResponse, RefineTagsOptions, SeedAssetsOptions, SeedAssetsResponse, SeedStatusResponse, TagHistogramResponse, TagsModificationResponse, UploadAssetOptions } from "../types/api.js";
import { FeatureBase } from "./base.js";
/** Assets API helpers (`/api/assets` & `/api/tags`, ComfyUI v0.44+ and Comfy Cloud). */
export declare class AssetsFeature extends FeatureBase {
    constructor(client: ComfyApi);
    checkSupported(): Promise<boolean>;
    listAssets(options?: ListAssetsOptions): Promise<ListAssetsResponse>;
    getAsset(id: string): Promise<Asset | null>;
    /**
     * Check whether an asset with the given canonical BLAKE3 hash (`blake3:<hex>`) already exists (`HEAD /api/assets/hash/{hash}`).
     */
    assetExistsByHash(hash: string): Promise<boolean>;
    /**
     * Build the content download URL for an asset (`GET /api/assets/{id}/content`).
     */
    getAssetContentUrl(id: string, options?: AssetDownloadOptions): string;
    /**
     * Download the raw content bytes of an asset (`GET /api/assets/{id}/content`).
     */
    downloadAsset(id: string, options?: AssetDownloadOptions): Promise<AssetContentResponse>;
    uploadAsset(file: Buffer | Blob, fileName: string, options?: UploadAssetOptions): Promise<AssetCreated>;
    createAssetFromHash(options: CreateAssetFromHashOptions): Promise<AssetCreated>;
    updateAsset(id: string, update: AssetUpdate): Promise<AssetUpdated>;
    deleteAsset(id: string, options?: {
        delete_content?: boolean;
    } | boolean): Promise<void>;
    addTags(id: string, tags: string[]): Promise<TagsModificationResponse>;
    removeTags(id: string, tags: string[]): Promise<TagsModificationResponse>;
    /**
     * List known asset tags with usage counts (`GET /api/tags`).
     */
    listTags(options?: ListTagsOptions): Promise<ListTagsResponse>;
    /**
     * Get tag histogram counts for filtered assets (`GET /api/assets/tags/refine`).
     */
    refineTags(options?: RefineTagsOptions): Promise<TagHistogramResponse>;
    /**
     * Trigger asset seeding/scanning across roots (`POST /api/assets/seed`).
     */
    seedAssets(options?: SeedAssetsOptions): Promise<SeedAssetsResponse>;
    /**
     * Retrieve current asset scan/seed status (`GET /api/assets/seed/status`).
     */
    getSeedStatus(): Promise<SeedStatusResponse>;
    /**
     * Cancel an in-progress asset scan (`POST /api/assets/seed/cancel`).
     */
    cancelSeed(): Promise<{
        status: string;
    }>;
    /**
     * Soft-mark assets outside known roots as missing (`POST /api/assets/prune`).
     */
    pruneAssets(): Promise<PruneAssetsResponse>;
    private modifyTags;
}
//# sourceMappingURL=assets.d.ts.map