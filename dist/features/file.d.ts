import { ComfyApi } from "../client.js";
import { ImageInfo, ImageViewOptions, UserDataFullInfoEntry, UserDataV2Entry } from "../types/api.js";
import { FeatureBase } from "./base.js";
/** File upload helpers and userdata file operations. */
export declare class FileFeature extends FeatureBase {
    constructor(client: ComfyApi);
    /**
     * Uploads an image file to the server.
     * @param file - The image file to upload.
     * @param fileName - The name of the image file.
     * @param config - Optional upload configuration (`override`, `subfolder`, `type`).
     * @returns A Promise that resolves to an object containing the image information and the URL of the uploaded image,
     *          or false if the upload fails.
     */
    uploadImage(file: Buffer | Blob, fileName: string, config?: {
        override?: boolean;
        subfolder?: string;
        type?: string;
    }): Promise<{
        info: ImageInfo;
        url: string;
    } | false>;
    /**
     * Uploads a mask file to the server.
     *
     * @param file - The mask file to upload, can be a Buffer or Blob.
     * @param originalRef - The original reference information for the file.
     * @returns A Promise that resolves to an object containing the image info and URL if the upload is successful, or false if the upload fails.
     */
    uploadMask(file: Buffer | Blob, originalRef: ImageInfo): Promise<{
        info: ImageInfo;
        url: string;
    } | false>;
    /**
     * Returns the path to an image based on the provided image information.
     * @param imageInfo - The information of the image (supports `blake3:...` asset hashes on ComfyUI v0.44+).
     * @param viewOptions - Optional `/view` parameters (`preview`, `channel`).
     * @returns The path to the image.
     */
    getPathImage(imageInfo: ImageInfo, viewOptions?: ImageViewOptions): string;
    /**
     * Get blob of image based on the provided image information. Use when the server has credentials.
     */
    getImage(imageInfo: ImageInfo, viewOptions?: ImageViewOptions): Promise<Blob>;
    /**
     * Retrieves a user data file for the current user.
     * @param {string} file The name of the userdata file to load.
     * @returns {Promise<Response>} The fetch response object.
     */
    getUserData(file: string): Promise<Response>;
    /**
     * Stores a user data file for the current user.
     * @param {string} file The name of the userdata file to save.
     * @param {unknown} data The data to save to the file.
     * @param {RequestInit & { overwrite?: boolean, fullInfo?: boolean, stringify?: boolean, throwOnError?: boolean }} [options] Additional options for storing the file.
     * @returns {Promise<Response>}
     */
    storeUserData(file: string, data: unknown, options?: Omit<RequestInit, "headers"> & {
        headers?: Record<string, string>;
        overwrite?: boolean;
        fullInfo?: boolean;
        stringify?: boolean;
        throwOnError?: boolean;
    }): Promise<Response>;
    /**
     * Deletes a user data file for the current user.
     * @param {string} file The name of the userdata file to delete.
     * @returns {Promise<void>}
     */
    deleteUserData(file: string): Promise<void>;
    /**
     * Moves a user data file for the current user.
     * @param {string} source The userdata file to move.
     * @param {string} dest The destination for the file.
     * @param {RequestInit & { overwrite?: boolean, fullInfo?: boolean }} [options] Additional options for moving the file.
     * @returns {Promise<Response>}
     */
    moveUserData(source: string, dest: string, options?: RequestInit & {
        overwrite?: boolean;
        fullInfo?: boolean;
    }): Promise<Response>;
    /**
     * Lists user data files for the current user (`GET /userdata`).
     */
    listUserData(dir: string, recurse?: boolean, split?: boolean): Promise<string[]>;
    listUserData(dir: string, recurse: boolean | undefined, split: boolean | undefined, fullInfo: true | {
        fullInfo: true;
    }): Promise<UserDataFullInfoEntry[]>;
    /**
     * Lists structured files and directories in the user's data storage (`GET /v2/userdata`).
     * @param relativePath Optional relative directory path within user data root (defaults to `""`).
     */
    listUserDataV2(relativePath?: string): Promise<UserDataV2Entry[]>;
}
//# sourceMappingURL=file.d.ts.map