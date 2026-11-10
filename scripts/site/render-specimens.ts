/**
 * Renders the site's specimen imagery on a real ComfyUI server through comfyui-node.
 *
 * Every image on the GitHub Pages site comes from this script: the hero plate via the SDK
 * (`api.run(Workflow)`), the seed series via the MCP `comfy_generate` tool, and the revision
 * pair via the MCP `comfy_revise` tool. Preview frames streamed over the WebSocket are kept
 * so the page can replay the real develop sequence.
 *
 * Usage: COMFY_HOST=http://127.0.0.1:8188 bun scripts/site/render-specimens.ts
 */
import { mkdir, writeFile, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ComfyApi, Workflow } from "../../src/index.ts";
import { RecipeCatalog } from "../../src/mcp/recipe-catalog.ts";
import { createComfyMcpServer } from "../../src/mcp/server.ts";

const HOST = process.env.COMFY_HOST || "http://127.0.0.1:8188";
const OUT = resolve(import.meta.dir, "../../site/specimens");
const TMP = resolve(import.meta.dir, "../../.impeccable/specimen-tmp");

const HERO_PROMPT =
  "Herbarium specimen of red and violet seaweed, delicate branching algae fronds pressed flat on black archival paper, natural history museum photograph, soft raking light, extremely fine detail";
const SERIES_PROMPT =
  "A metallic jewel beetle specimen pinned on black velvet, entomology collection photograph, iridescent emerald and copper shell, macro lens, crisp detail";
const REVISE_PARENT =
  "A nautilus shell cut in half showing its pearly spiral chambers, lying on black slate, museum photograph, warm tungsten light";
const REVISE_CHILD =
  "A nautilus shell cut in half showing its pearly spiral chambers, lying on black slate, museum photograph, cold blue moonlight, deep shadows";

const HERO_SEEDS = [1843, 20251, 77115];
const HERO_SAMPLERS = ["euler", "exp_heun_2_x0"];

function toWebp(src: string, dest: string, width?: number, quality = 82) {
  const vf = width ? ["-vf", `scale=${width}:-2:flags=lanczos`] : [];
  const r = spawnSync("ffmpeg", ["-loglevel", "error", "-y", "-i", src, ...vf, "-quality", String(quality), dest]);
  if (r.status !== 0) throw new Error(`ffmpeg failed for ${src}: ${r.stderr?.toString()}`);
}

async function saveBlob(blob: Blob, path: string) {
  await writeFile(path, Buffer.from(await blob.arrayBuffer()));
}

function previewOnly(graph: Record<string, any>) {
  for (const node of Object.values(graph)) {
    if (node?.class_type === "SaveImage") {
      node.class_type = "PreviewImage";
      delete node.inputs.filename_prefix;
    }
  }
  return graph;
}

async function main() {
  await rm(TMP, { recursive: true, force: true });
  await mkdir(TMP, { recursive: true });
  await mkdir(OUT, { recursive: true });

  const api = new ComfyApi(HOST, "comfyui-node-site", { announceFeatureFlags: { supports_preview_metadata: true } });
  await api.ready();
  const stats = await api.ext.system.getSystemStats();
  const gpu = (stats.devices?.[0]?.name ?? "GPU").replace(/^cuda:\d+\s*/, "").replace(/\s*:.*$/, "").replace(/ Workstation Edition$/, "");

  const [unets, checkpoints, clips, vaes] = await Promise.all([
    api.ext.node.getUnets(),
    api.ext.node.getCheckpoints(),
    api.ext.node.getClips(),
    api.ext.node.getVaes()
  ]);
  const catalog = new RecipeCatalog();
  const available = { unets, checkpoints, clips, vaes };

  const manifest: any = {
    generatedAt: new Date().toISOString(),
    comfyui: stats.system.comfyui_version,
    library: "comfyui-node 1.12.0",
    gpu,
    hero: { prompt: HERO_PROMPT, recipe: "krea2_turbo", specimens: [] as any[] },
    series: null as any,
    revision: null as any
  };

  // ---------------------------------------------------------------- hero via the SDK
  for (const seed of HERO_SEEDS) {
    for (const sampler of HERO_SAMPLERS) {
      const id = `hero-${seed}-${sampler}`;
      const { workflow } = catalog.scaffold("krea2_turbo", available, { prompt: HERO_PROMPT, width: 832, height: 1024 } as any);
      previewOnly(workflow);
      const wf = Workflow.from(workflow).set("56.inputs.seed", seed).set("56.inputs.sampler_name", sampler);

      const frames: string[] = [];
      const t0 = performance.now();
      const job = await api.run(wf);
      job.on("preview_meta", async ({ blob }) => {
        const idx = frames.length + 1;
        const p = join(TMP, `${id}-f${idx}.jpg`);
        frames.push(p);
        await saveBlob(blob, p);
      });
      const result: any = await job.done();
      const elapsedMs = Math.round(performance.now() - t0);
      const img = result["29"]?.images?.[0];
      if (!img) throw new Error(`no image for ${id}`);
      const png = join(TMP, `${id}.png`);
      await saveBlob(await api.ext.file.getImage(img), png);
      toWebp(png, join(OUT, `${id}.webp`), 832, 86);

      // keep a fixed set of develop frames: steps 2, 4, 6 (step 8 is the final)
      await new Promise((r) => setTimeout(r, 150));
      const keep = [2, 4, 6].map((n) => frames[n - 1]).filter(Boolean);
      const frameFiles: string[] = [];
      keep.forEach((f, i) => {
        const name = `${id}-step${[2, 4, 6][i]}.webp`;
        toWebp(f!, join(OUT, name), 416, 70);
        frameFiles.push(name);
      });

      manifest.hero.specimens.push({
        id,
        seed,
        sampler,
        steps: 8,
        scheduler: "beta57",
        width: 832,
        height: 1024,
        elapsedMs,
        previewFrames: frames.length,
        image: `${id}.webp`,
        frames: frameFiles
      });
      console.log(`hero ${id}: ${elapsedMs}ms, ${frames.length} preview frames`);
    }
  }

  // ---------------------------------------------------------------- series + revision via the MCP server
  const { server } = createComfyMcpServer({ client: api, workflowDirs: [TMP] });
  const mcp = new Client({ name: "comfyui-node-site", version: "1.12.0" });
  const [ct, st] = InMemoryTransport.createLinkedPair();
  await server.connect(st);
  await mcp.connect(ct);

  const call = async (name: string, args: Record<string, unknown>) => {
    const res: any = await mcp.callTool({ name, arguments: args });
    if (res.isError) throw new Error(`${name}: ${res.content?.[0]?.text}`);
    return JSON.parse(res.content[0].text);
  };

  const seriesGraph = previewOnly(
    catalog.scaffold("krea2_turbo", available, { prompt: SERIES_PROMPT, width: 768, height: 768 } as any).workflow
  );
  const t1 = performance.now();
  const gen = await call("comfy_generate", { workflow: seriesGraph, count: 4, seed: 5100, seedPolicy: "sequential", wait: true, timeoutMs: 300000 });
  const seriesElapsed = Math.round(performance.now() - t1);
  const series: any[] = [];
  for (const [i, c] of (gen.candidates ?? []).entries()) {
    const png = join(TMP, `series-${i}.png`);
    await saveBlob(await api.ext.file.getImage({ filename: c.filename, subfolder: c.subfolder ?? "", type: c.type ?? "temp" }), png);
    const name = `series-${c.seed}.webp`;
    toWebp(png, join(OUT, name), 640, 84);
    series.push({ seed: c.seed, image: name });
  }
  manifest.series = { prompt: SERIES_PROMPT, recipe: "krea2_turbo", tool: "comfy_generate", count: 4, seedPolicy: "sequential", runId: gen.runId, elapsedMs: seriesElapsed, specimens: series };
  console.log(`series: ${series.length} candidates in ${seriesElapsed}ms`);

  const parentGraph = previewOnly(
    catalog.scaffold("krea2_turbo", available, { prompt: REVISE_PARENT, width: 832, height: 1024 } as any).workflow
  );
  const parent = await call("comfy_generate", { workflow: parentGraph, count: 1, seed: 2718, wait: true, timeoutMs: 300000 });
  const child = await call("comfy_revise", {
    runId: parent.runId,
    prompt: REVISE_CHILD,
    seedPolicy: "keep",
    note: "Same shell, same seed: swap warm tungsten for cold moonlight",
    wait: true,
    timeoutMs: 300000
  });
  const pair: any = {};
  for (const [key, run] of [["parent", parent], ["child", child]] as const) {
    const c = run.candidates[0];
    const png = join(TMP, `${key}.png`);
    await saveBlob(await api.ext.file.getImage({ filename: c.filename, subfolder: c.subfolder ?? "", type: c.type ?? "temp" }), png);
    toWebp(png, join(OUT, `revise-${key}.webp`), 640, 84);
    pair[key] = { runId: run.runId, seed: c.seed, image: `revise-${key}.webp` };
  }
  manifest.revision = {
    tool: "comfy_revise",
    parentPrompt: REVISE_PARENT,
    childPrompt: REVISE_CHILD,
    seedPolicy: "keep",
    note: "Same shell, same seed: swap warm tungsten for cold moonlight",
    lineageVerified: child.parentRunId === parent.runId,
    ...pair
  };
  console.log(`revision: parent ${parent.runId} -> child ${child.runId} (lineage ${manifest.revision.lineageVerified})`);

  await mcp.close();
  await server.close();

  // tidy: drop this script's prompt history from the server
  const promptIds = [...(gen.promptIds ?? []), ...(parent.promptIds ?? []), ...(child.promptIds ?? [])];
  await api.ext.history.deleteHistory(promptIds).catch(() => {});
  await api.ext.system.freeMemory(true, true).catch(() => {});
  api.destroy();

  await writeFile(join(OUT, "specimens.json"), JSON.stringify(manifest, null, 2));
  console.log(`wrote ${join(OUT, "specimens.json")}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
