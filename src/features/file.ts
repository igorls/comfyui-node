import { ComfyApi } from "../client.js";
import { ImageInfo, ImageViewOptions, UserDataFullInfoEntry, UserDataV2Entry } from "../types/api.js";
import { FeatureBase } from "./base.js";

function buildViewParams(imageInfo: ImageInfo, viewOptions?: ImageViewOptions): URLSearchParams {
  const params = new URLSearchParams({
    filename: imageInfo.filename,
    type: imageInfo.type,
    subfolder: imageInfo.subfolder ?? ""
  });

  if (viewOptions?.preview) {
    if (typeof viewOptions.preview === "string") {
      params.set("preview", viewOptions.preview);
    } else {
      const fmt = viewOptions.preview.format ?? "webp";
      const quality = viewOptions.preview.quality;
      params.set("preview", quality !== undefined ? `${fmt};${quality}` : fmt);
    }
  }

  if (viewOptions?.channel) {
    params.set("channel", viewOptions.channel);
  }

  return params;
}

/** File upload helpers and userdata file operations. */
export class FileFeature extends FeatureBase {
  constructor(client: ComfyApi) {
    super(client);
  }

  /**
   * Uploads an image file to the server.
   * @param file - The image file to upload.
   * @param fileName - The name of the image file.
   * @param config - Optional upload configuration (`override`, `subfolder`, `type`).
   * @returns A Promise that resolves to an object containing the image information and the URL of the uploaded image,
   *          or false if the upload fails.
   */
  async uploadImage(
    file: Buffer | Blob,
    fileName: string,
    config?: {
      override?: boolean;
      subfolder?: string;
      type?: string;
    }
  ): Promise<{ info: ImageInfo; url: string } | false> {
    const formData = new FormData();
    const fileBlob = file instanceof Buffer ? new Blob([new Uint8Array(file)]) : (file as Blob);
    formData.append("image", fileBlob, fileName);
    formData.append("subfolder", config?.subfolder ?? "");
    formData.append("overwrite", config?.override?.toString() ?? "false");
    if (config?.type) {
      formData.append("type", config.type);
    }

    try {
      const response = await this.client.fetchApi("/upload/image", {
        method: "POST",
        body: formData
      });
      const imgInfo = (await response.json()) as Record<string, unknown>;
      const mapped: ImageInfo = {
        ...imgInfo,
        filename: String(imgInfo.filename ?? imgInfo.name ?? fileName),
        subfolder: String(imgInfo.subfolder ?? config?.subfolder ?? ""),
        type: String(imgInfo.type ?? config?.type ?? "input")
      };

      if (!response.ok) {
        return false;
      }

      return {
        info: mapped,
        url: this.getPathImage(mapped)
      };
    } catch {
      return false;
    }
  }

  /**
   * Uploads a mask file to the server.
   *
   * @param file - The mask file to upload, can be a Buffer or Blob.
   * @param originalRef - The original reference information for the file.
   * @returns A Promise that resolves to an object containing the image info and URL if the upload is successful, or false if the upload fails.
   */
  async uploadMask(file: Buffer | Blob, originalRef: ImageInfo): Promise<{ info: ImageInfo; url: string } | false> {
    const formData = new FormData();

    const fileBlob = file instanceof Buffer ? new Blob([new Uint8Array(file)]) : (file as Blob);
    formData.append("image", fileBlob, "mask.png");

    formData.append("original_ref", JSON.stringify(originalRef));

    try {
      const response = await this.client.fetchApi("/upload/mask", {
        method: "POST",
        body: formData
      });

      if (!response.ok) {
        return false;
      }

      const imgInfo = (await response.json()) as Record<string, unknown>;
      const mapped: ImageInfo = {
        ...imgInfo,
        filename: String(imgInfo.filename ?? imgInfo.name ?? "mask.png"),
        subfolder: String(imgInfo.subfolder ?? originalRef.subfolder ?? ""),
        type: String(imgInfo.type ?? originalRef.type ?? "input")
      };
      return {
        info: mapped,
        url: this.getPathImage(mapped)
      };
    } catch {
      return false;
    }
  }

  /**
   * Returns the path to an image based on the provided image information.
   * @param imageInfo - The information of the image (supports `blake3:...` asset hashes on ComfyUI v0.44+).
   * @param viewOptions - Optional `/view` parameters (`preview`, `channel`).
   * @returns The path to the image.
   */
  getPathImage(imageInfo: ImageInfo, viewOptions?: ImageViewOptions): string {
    const params = buildViewParams(imageInfo, viewOptions);
    return this.client.apiURL(`/view?${params}`);
  }

  /**
   * Get blob of image based on the provided image information. Use when the server has credentials.
   */
  async getImage(imageInfo: ImageInfo, viewOptions?: ImageViewOptions): Promise<Blob> {
    const params = buildViewParams(imageInfo, viewOptions);
    return this.client.fetchApi(`/view?${params}`).then((res) => res.blob());
  }

  /**
   * Retrieves a user data file for the current user.
   * @param {string} file The name of the userdata file to load.
   * @returns {Promise<Response>} The fetch response object.
   */
  async getUserData(file: string): Promise<Response> {
    return this.client.fetchApi(`/userdata/${encodeURIComponent(file)}`);
  }

  /**
   * Stores a user data file for the current user.
   * @param {string} file The name of the userdata file to save.
   * @param {unknown} data The data to save to the file.
   * @param {RequestInit & { overwrite?: boolean, fullInfo?: boolean, stringify?: boolean, throwOnError?: boolean }} [options] Additional options for storing the file.
   * @returns {Promise<Response>}
   */
  async storeUserData(
    file: string,
    data: unknown,
    options: Omit<RequestInit, "headers"> & {
      headers?: Record<string, string>;
      overwrite?: boolean;
      fullInfo?: boolean;
      stringify?: boolean;
      throwOnError?: boolean;
    } = { overwrite: true, stringify: true, throwOnError: true }
  ): Promise<Response> {
    const {
      overwrite = true,
      fullInfo,
      stringify = true,
      throwOnError = true,
      headers: callerHeaders,
      ...restOptions
    } = options;
    const params = new URLSearchParams({
      overwrite: String(overwrite)
    });
    if (fullInfo !== undefined) {
      params.set("full_info", String(fullInfo));
    }

    const response = await this.client.fetchApi(`/userdata/${encodeURIComponent(file)}?${params}`, {
      ...restOptions,
      method: "POST",
      headers: {
        "Content-Type": stringify ? "application/json" : "application/octet-stream",
        ...(callerHeaders ?? {})
      },
      body: stringify ? JSON.stringify(data) : (data as BodyInit)
    });

    if (response.status !== 200 && throwOnError !== false) {
      throw new Error(`Error storing user data file '${file}': ${response.status} ${response.statusText}`);
    }

    return response;
  }

  /**
   * Deletes a user data file for the current user.
   * @param {string} file The name of the userdata file to delete.
   * @returns {Promise<void>}
   */
  async deleteUserData(file: string): Promise<void> {
    const response = await this.client.fetchApi(`/userdata/${encodeURIComponent(file)}`, {
      method: "DELETE"
    });

    if (response.status !== 204) {
      throw new Error(`Error removing user data file '${file}': ${response.status} ${response.statusText}`);
    }
  }

  /**
   * Moves a user data file for the current user.
   * @param {string} source The userdata file to move.
   * @param {string} dest The destination for the file.
   * @param {RequestInit & { overwrite?: boolean, fullInfo?: boolean }} [options] Additional options for moving the file.
   * @returns {Promise<Response>}
   */
  async moveUserData(
    source: string,
    dest: string,
    options: RequestInit & { overwrite?: boolean; fullInfo?: boolean } = { overwrite: false }
  ): Promise<Response> {
    const params = new URLSearchParams({
      overwrite: String(options.overwrite ?? false)
    });
    if (options.fullInfo !== undefined) {
      params.set("full_info", String(options.fullInfo));
    }
    return this.client.fetchApi(`/userdata/${encodeURIComponent(source)}/move/${encodeURIComponent(dest)}?${params}`, {
      method: "POST"
    });
  }

  /**
   * Lists user data files for the current user (`GET /userdata`).
   */
  async listUserData(dir: string, recurse?: boolean, split?: boolean): Promise<string[]>;
  async listUserData(
    dir: string,
    recurse: boolean | undefined,
    split: boolean | undefined,
    fullInfo: true | { fullInfo: true }
  ): Promise<UserDataFullInfoEntry[]>;
  async listUserData(
    dir: string,
    recurse?: boolean,
    split?: boolean,
    fullInfo?: boolean | { fullInfo?: boolean }
  ): Promise<string[] | UserDataFullInfoEntry[]> {
    const resolvedFullInfo = typeof fullInfo === "object" && fullInfo !== null ? fullInfo.fullInfo : fullInfo;
    const params = new URLSearchParams({
      dir: dir || ".",
      recurse: recurse?.toString() ?? "",
      split: split?.toString() ?? ""
    });
    if (resolvedFullInfo !== undefined) {
      params.set("full_info", String(resolvedFullInfo));
    }

    const response = await this.client.fetchApi(`/userdata?${params}`);

    if (response.status === 404) return [];
    if (response.status !== 200) {
      throw new Error(`Error getting user data list '${dir}': ${response.status} ${response.statusText}`);
    }

    return response.json() as Promise<string[] | UserDataFullInfoEntry[]>;
  }

  /**
   * Lists structured files and directories in the user's data storage (`GET /v2/userdata`).
   * @param relativePath Optional relative directory path within user data root (defaults to `""`).
   */
  async listUserDataV2(relativePath = ""): Promise<UserDataV2Entry[]> {
    const query = relativePath ? `?${new URLSearchParams({ path: relativePath })}` : "";
    const response = await this.client.fetchApi(`/v2/userdata${query}`);

    if (response.status === 404) {
      return [];
    }
    if (!response.ok) {
      throw new Error(`Error getting v2 user data list '${relativePath}': ${response.status} ${response.statusText}`);
    }

    return response.json() as Promise<UserDataV2Entry[]>;
  }
}
