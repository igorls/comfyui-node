import { describe, expect, it, mock } from "bun:test";
import { AssetsFeature } from "../src/features/assets.js";

describe("AssetsFeature", () => {
  const createMockClient = (fetchResponse: any) => {
    const mockFetch = mock(async () => fetchResponse);
    return {
      fetchApi: mockFetch,
      apiURL: (route: string) => `http://localhost:8188${route}`,
      id: "test-client",
      apiHost: "http://localhost:8188"
    } as any;
  };

  it("checks support via /api/assets", async () => {
    const client = createMockClient({ ok: true });
    const feature = new AssetsFeature(client);

    await expect(feature.checkSupported()).resolves.toBe(true);
    expect(client.fetchApi).toHaveBeenCalledWith("/api/assets?limit=1");
  });

  it("builds ComfyUI v0.44 list query params (tags_all/any/none, after cursor) and omits removed metadata_filter", async () => {
    const client = createMockClient({
      ok: true,
      json: async () => ({ assets: [], total: 0, has_more: false })
    });
    const feature = new AssetsFeature(client);

    await feature.listAssets({
      tags_all: ["output", "image"],
      tags_any: ["sdxl", "flux"],
      tags_none: ["temp"],
      metadata_filter: { width: 1024 },
      limit: 20,
      offset: 40,
      after: "cursor_abc",
      sort: "updated_at",
      order: "asc",
      include_public: false
    });

    const calledUrl = client.fetchApi.mock.calls[0][0];
    expect(calledUrl).toContain("/api/assets?");
    expect(calledUrl).toContain("tags_all=output%2Cimage");
    expect(calledUrl).toContain("tags_any=sdxl%2Cflux");
    expect(calledUrl).toContain("tags_none=temp");
    expect(calledUrl).not.toContain("metadata_filter=");
    expect(calledUrl).toContain("limit=20");
    expect(calledUrl).toContain("offset=40");
    expect(calledUrl).toContain("after=cursor_abc");
    expect(calledUrl).toContain("sort=updated_at");
    expect(calledUrl).toContain("order=asc");
    expect(calledUrl).toContain("include_public=false");
  });

  it("preserves legacy include_tags/exclude_tags and maps deprecated cursor alias to after", async () => {
    const client = createMockClient({
      ok: true,
      json: async () => ({ assets: [], total: 0, has_more: false })
    });
    const feature = new AssetsFeature(client);

    await feature.listAssets({
      include_tags: ["output"],
      exclude_tags: ["temp"],
      cursor: "legacy_next"
    });

    const calledUrl = client.fetchApi.mock.calls[0][0];
    expect(calledUrl).toContain("include_tags=output");
    expect(calledUrl).toContain("exclude_tags=temp");
    expect(calledUrl).toContain("after=legacy_next");
  });

  it("returns null for missing asset details", async () => {
    const client = createMockClient({
      ok: false,
      status: 404,
      json: async () => ({ error: { code: "ASSET_NOT_FOUND", message: "Asset not found" } })
    });
    const feature = new AssetsFeature(client);

    await expect(feature.getAsset("missing")).resolves.toBeNull();
  });

  it("checks hash existence via HEAD /api/assets/hash/{hash}", async () => {
    const okClient = createMockClient({ ok: true, status: 200 });
    const okFeature = new AssetsFeature(okClient);
    await expect(okFeature.assetExistsByHash("BLAKE3:ABCDEF")).resolves.toBe(true);
    expect(okClient.fetchApi).toHaveBeenCalledWith("/api/assets/hash/blake3%3Aabcdef", { method: "HEAD" });

    const missClient = createMockClient({ ok: false, status: 404 });
    const missFeature = new AssetsFeature(missClient);
    await expect(missFeature.assetExistsByHash("blake3:0000")).resolves.toBe(false);
  });

  it("downloads asset content and parses RFC 5987 Content-Disposition filename", async () => {
    const headers = new Headers({
      "content-type": "image/png",
      "content-disposition": "attachment; filename*=UTF-8''cat%20portrait.png"
    });
    const client = createMockClient({
      ok: true,
      status: 200,
      headers,
      blob: async () => new Blob(["png-bytes"], { type: "image/png" })
    });
    const feature = new AssetsFeature(client);

    expect(feature.getAssetContentUrl("id-1", { disposition: "inline" })).toBe(
      "http://localhost:8188/api/assets/id-1/content?disposition=inline"
    );

    const downloaded = await feature.downloadAsset("id-1", { disposition: "attachment" });
    expect(client.fetchApi).toHaveBeenCalledWith("/api/assets/id-1/content?disposition=attachment");
    expect(downloaded.contentType).toBe("image/png");
    expect(downloaded.filename).toBe("cat portrait.png");
    expect(await downloaded.blob.text()).toBe("png-bytes");
  });

  it("lists tags, refines tag histograms, and manages seed/prune lifecycle", async () => {
    const tagsClient = createMockClient({
      ok: true,
      json: async () => ({ tags: [{ name: "models", count: 5 }], total: 1, has_more: false })
    });
    const tagsFeature = new AssetsFeature(tagsClient);
    const tagsRes = await tagsFeature.listTags({ prefix: "mod", limit: 10, order: "count_desc" });
    expect(tagsClient.fetchApi).toHaveBeenCalledWith("/api/tags?prefix=mod&limit=10&order=count_desc");
    expect(tagsRes.tags[0]?.name).toBe("models");

    const refineClient = createMockClient({
      ok: true,
      json: async () => ({ tag_counts: { models: 3, checkpoints: 2 } })
    });
    const refineFeature = new AssetsFeature(refineClient);
    const hist = await refineFeature.refineTags({ tags_all: ["models"], limit: 50 });
    expect(refineClient.fetchApi).toHaveBeenCalledWith("/api/assets/tags/refine?tags_all=models&limit=50");
    expect(hist.tag_counts.checkpoints).toBe(2);

    const seedClient = createMockClient({
      ok: true,
      status: 200,
      json: async () => ({ status: "completed", progress: { scanned: 10, total: 10, created: 2, skipped: 8 } })
    });
    const seedFeature = new AssetsFeature(seedClient);
    const seedRes = await seedFeature.seedAssets({ roots: ["models", "output"], wait: true });
    expect(seedClient.fetchApi.mock.calls[0][0]).toBe("/api/assets/seed?wait=true");
    expect(seedRes.status).toBe("completed");
    expect((await seedFeature.getSeedStatus()).status).toBe("completed");
    expect((await seedFeature.cancelSeed()).status).toBe("completed");

    const pruneClient = createMockClient({
      ok: false,
      status: 409,
      json: async () => ({ status: "scan_running", marked: 0 })
    });
    const pruneFeature = new AssetsFeature(pruneClient);
    const pruneRes = await pruneFeature.pruneAssets();
    expect(pruneRes.status).toBe("scan_running");

    const mutateClient = createMockClient({
      ok: true,
      status: 200,
      json: async () => ({ added: ["fav"], already_present: [], total_tags: ["fav"], protected: [] })
    });
    const mutateFeature = new AssetsFeature(mutateClient);
    await mutateFeature.createAssetFromHash({ hash: "blake3:abc", name: "linked.png", tags: ["input"] });
    await mutateFeature.updateAsset("asset-1", { name: "renamed.png", user_metadata: { rating: 5 } });
    await mutateFeature.addTags("asset-1", ["fav"]);
    await mutateFeature.removeTags("asset-1", ["old"]);
    await mutateFeature.deleteAsset("asset-1", false);
    expect(mutateClient.fetchApi).toHaveBeenCalledWith("/api/assets/asset-1?delete_content=false", { method: "DELETE" });
  });

  it("uploads assets with metadata and hash form data", async () => {
    const client = createMockClient({
      ok: true,
      json: async () => ({
        id: "asset-1",
        name: "image.png",
        hash: "blake3:abc",
        size: 4,
        created_at: "2026-06-20T00:00:00Z",
        updated_at: "2026-06-20T00:00:00Z",
        created_new: true
      })
    });
    const feature = new AssetsFeature(client);

    const result = await feature.uploadAsset(new Blob(["data"], { type: "image/png" }), "image.png", {
      tags: ["input"],
      hash: "blake3:abc",
      user_metadata: { source: "test" }
    });
    const [url, options] = client.fetchApi.mock.calls[0];

    expect(url).toBe("/api/assets");
    expect(options.method).toBe("POST");
    expect(options.body).toBeInstanceOf(FormData);
    expect((options.body as FormData).get("hash")).toBe("blake3:abc");
    expect(result.created_new).toBe(true);
  });
});
