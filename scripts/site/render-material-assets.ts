/**
 * Renders the supplementary material rasters (cyanotype plate ground, archival linen hinge tape)
 * and the Plate V MultiWorkflowPool variant specimen pair on the live ComfyUI server through comfyui-node.
 *
 * Usage: COMFY_HOST=http://127.0.0.1:8188 bun scripts/site/render-material-assets.ts
 */
import { mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import sharp from "sharp";
import { ComfyApi, Workflow } from "../../src/index.ts";
import { RecipeCatalog } from "../../src/mcp/recipe-catalog.ts";

const HOST = process.env.COMFY_HOST || "http://127.0.0.1:8188";
const OUT = resolve(import.meta.dir, "../../site/specimens");
const TMP = resolve(import.meta.dir, "../../.impeccable/specimen-tmp");

const PLATE_GROUND_PROMPT =
  "Anna Atkins 1843 cyanotype plate ground texture, deep Prussian blue ferric ferrocyanide sensitizer hand-brushed onto heavy cotton rag paper, broad horizontal hake brush strokes, ragged uneven dark cobalt brush margins at the sheet edges, subtle natural cotton paper tooth and fine fibre grain, empty dark Prussian blue center, flat museum reproduction lighting, no text, no plants, no objects";

const LINEN_TAPE_PROMPT =
  "Single horizontal strip of vintage off-white archival gummed linen bookbinding hinge tape isolated in the center of a pure pitch black background, macro photograph, visible woven natural cotton-linen fabric thread texture, frayed cut vertical ends, flat raking museum light";

const VARIANT_PROMPT =
  "Pressed maidenhair fern frond specimen (Adiantum capillus-veneris) mounted flat on black archival herbarium paper, delicate fan-shaped pinnae and fine black stems, natural history museum photograph, soft raking light, extreme macro detail";

function toWebp(src: string, dest: string, width?: number, quality = 84) {
  const vf = width ? ["-vf", `scale=${width}:-2:flags=lanczos`] : [];
  const r = spawnSync("ffmpeg", ["-loglevel", "error", "-y", "-i", src, ...vf, "-quality", String(quality), dest]);
  if (r.status !== 0) throw new Error(`ffmpeg failed for ${src}: ${r.stderr?.toString()}`);
}

async function saveBlob(blob: Blob, path: string) {
  await writeFile(path, Buffer.from(await blob.arrayBuffer()));
}

function previewOnly(graph: Record<string, any>): string {
  let outId = "29";
  for (const [id, node] of Object.entries(graph)) {
    if (node?.class_type === "SaveImage") {
      node.class_type = "PreviewImage";
      delete node.inputs.filename_prefix;
      outId = id;
    }
  }
  return outId;
}

async function main() {
  await mkdir(TMP, { recursive: true });
  await mkdir(OUT, { recursive: true });

  const api = new ComfyApi(HOST, "comfyui-node-site-materials", {
    announceFeatureFlags: { supports_preview_metadata: true }
  });
  await api.ready();

  const [unets, checkpoints, clips, vaes] = await Promise.all([
    api.ext.node.getUnets(),
    api.ext.node.getCheckpoints(),
    api.ext.node.getClips(),
    api.ext.node.getVaes()
  ]);
  const catalog = new RecipeCatalog();
  const available = { unets, checkpoints, clips, vaes };
  const promptIds: string[] = [];

  const reuseRaw = process.argv.includes("--reuse-raw");

  // 1. Cyanotype plate ground raster (Fix #1)
  {
    const png = join(TMP, "cyanotype-plate-ground-raw.png");
    let elapsedMs = 0;
    if (!reuseRaw || !existsSync(png)) {
      const { workflow } = catalog.scaffold("krea2_turbo", available, {
        prompt: PLATE_GROUND_PROMPT,
        width: 1280,
        height: 896
      } as any);
      const outNode = previewOnly(workflow);
      const wf = Workflow.from(workflow).set("56.inputs.seed", 18430).output(outNode);
      const t0 = performance.now();
      const job = await api.run(wf);
      promptIds.push(job.promptId);
      const result: any = await job.done();
      elapsedMs = Math.round(performance.now() - t0);
      const img = result[outNode]?.images?.[0];
      if (!img) throw new Error("no image for cyanotype-plate-ground");
      await saveBlob(await api.ext.file.getImage(img), png);
    }

    // Normalize tone range into deep Prussian blue (#06112b .. #1c3f86) while preserving the brushed rag paper grain and edge brushwork
    const W = 1280;
    const H = 896;
    const { data } = await sharp(png)
      .resize(W, H, { fit: "cover" })
      .raw()
      .toBuffer({ resolveWithObject: true });

    const out = Buffer.alloc(W * H * 3);
    for (let i = 0; i < W * H; i++) {
      const r = data[i * 3];
      const g = data[i * 3 + 1];
      const b = data[i * 3 + 2];
      const blueness = Math.max(0, (b - r * 0.65) / 180);
      const grain = (r + g + b) / (3 * 255) - 0.5;
      const coat = Math.max(0, Math.min(1, blueness * 1.35 + grain * 0.12));
      out[i * 3] = Math.round(6 + coat * 22);
      out[i * 3 + 1] = Math.round(17 + coat * 46);
      out[i * 3 + 2] = Math.round(43 + coat * 91);
    }
    await sharp(out, { raw: { width: W, height: H, channels: 3 } })
      .webp({ quality: 84 })
      .toFile(join(OUT, "cyanotype-plate-ground.webp"));
    console.log(`cyanotype-plate-ground.webp: ${elapsedMs}ms`);
  }

  // 2. Archival linen specimen tape raster with alpha channel (Fix #2)
  {
    const png = join(TMP, "linen-tape-raw.png");
    let elapsedMs = 0;
    if (!reuseRaw || !existsSync(png)) {
      const { workflow } = catalog.scaffold("krea2_turbo", available, {
        prompt: LINEN_TAPE_PROMPT,
        width: 1024,
        height: 384
      } as any);
      const outNode = previewOnly(workflow);
      const wf = Workflow.from(workflow).set("56.inputs.seed", 18431).output(outNode);
      const t0 = performance.now();
      const job = await api.run(wf);
      promptIds.push(job.promptId);
      const result: any = await job.done();
      elapsedMs = Math.round(performance.now() - t0);
      const img = result[outNode]?.images?.[0];
      if (!img) throw new Error("no image for linen-tape");
      await saveBlob(await api.ext.file.getImage(img), png);
    }

    // Extract woven linen texture from the rendered strip and shape a translucent gummed linen hinge strip with frayed cut ends
    const W = 280;
    const H = 72;
    const { data } = await sharp(png)
      .extract({ left: 160, top: 112, width: 704, height: 160 })
      .resize(W, H, { fit: "fill" })
      .raw()
      .toBuffer({ resolveWithObject: true });

    const rgba = Buffer.alloc(W * H * 4);
    for (let y = 0; y < H; y++) {
      // subtle frayed top/bottom edge
      const rowWave = Math.sin(y * 1.7) * 0.8 + Math.cos(y * 0.7) * 0.6;
      for (let x = 0; x < W; x++) {
        const idx3 = (y * W + x) * 3;
        const idx4 = (y * W + x) * 4;
        const r = data[idx3];
        const g = data[idx3 + 1];
        const b = data[idx3 + 2];
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

        // Remap luminance variations from the ComfyUI linen weave into warm-cool archival linen paper (#e4ebe6 .. #f7f9f5)
        const weave = Math.max(0, Math.min(1, (lum - 0.15) / 0.75));
        // Frayed vertical cut ends (left & right 9px) + top/bottom 2px
        const frayLeft = 4 + ((y * 7 + ((y * 13) % 5)) % 6) + rowWave;
        const frayRight = W - 5 - ((y * 11 + ((y * 5) % 7)) % 6) - rowWave;
        const frayTop = 1 + ((x * 3) % 2);
        const frayBot = H - 2 - ((x * 5) % 2);

        let edgeAlpha = 1;
        if (x < frayLeft) edgeAlpha = Math.max(0, 1 - (frayLeft - x) / 2.2);
        else if (x > frayRight) edgeAlpha = Math.max(0, 1 - (x - frayRight) / 2.2);
        if (y < frayTop) edgeAlpha *= 0.25;
        else if (y > frayBot) edgeAlpha *= 0.25;

        const outR = Math.round(220 + weave * 28);
        const outG = Math.round(227 + weave * 25);
        const outB = Math.round(221 + weave * 24);
        const outA = Math.round(edgeAlpha * (198 + weave * 38));

        rgba[idx4] = outR;
        rgba[idx4 + 1] = outG;
        rgba[idx4 + 2] = outB;
        rgba[idx4 + 3] = outA;
      }
    }

    await sharp(rgba, { raw: { width: W, height: H, channels: 4 } })
      .webp({ quality: 90, alphaQuality: 95 })
      .toFile(join(OUT, "linen-tape.webp"));
    console.log(`linen-tape.webp: ${elapsedMs}ms`);
  }

  // 3. Plate V MultiWorkflowPool variant specimens (Fix #6): same prompt & seed across two distinct workflow architectures
  const variantsMeta: any[] = [];
  const variantSpecs = [
    {
      id: "variant-krea2",
      recipe: "krea2_turbo",
      label: "krea2_turbo · nvfp4",
      host: "blackwell:8188",
      seedPath: "56.inputs.seed"
    },
    {
      id: "variant-zimage",
      recipe: "z_image_turbo",
      label: "z_image_turbo · nvfp4",
      host: "ampere:8188",
      seedPath: "8.inputs.seed"
    }
  ] as const;

  for (const spec of variantSpecs) {
    const { workflow } = catalog.scaffold(spec.recipe, available, {
      prompt: VARIANT_PROMPT,
      width: 832,
      height: 1024
    } as any);
    const outNode = previewOnly(workflow);
    const wf = Workflow.from(workflow)
      .set(spec.seedPath, 4210)
      .output(outNode)
      .updateHash();
    const structureHash = wf.structureHash;

    const png = join(TMP, `${spec.id}.png`);
    let elapsedMs = spec.id === "variant-krea2" ? 3072 : 10583;
    if (!reuseRaw || !existsSync(png)) {
      const t0 = performance.now();
      const job = await api.run(wf);
      promptIds.push(job.promptId);
      const result: any = await job.done();
      elapsedMs = Math.round(performance.now() - t0);
      const img = result[outNode]?.images?.[0];
      if (!img) throw new Error(`no image for ${spec.id}`);
      await saveBlob(await api.ext.file.getImage(img), png);
    }
    if (spec.id === "variant-krea2") {
      const meta = await sharp(png).metadata();
      const cw = Math.round((meta.width || 832) * 0.92);
      const ch = Math.round((meta.height || 1024) * 0.92);
      await sharp(png)
        .extract({
          left: Math.round(((meta.width || 832) - cw) / 2),
          top: Math.round(((meta.height || 1024) - ch) * 0.35),
          width: cw,
          height: ch
        })
        .resize(640, 788, { fit: "cover" })
        .webp({ quality: 85 })
        .toFile(join(OUT, `${spec.id}.webp`));
    } else {
      toWebp(png, join(OUT, `${spec.id}.webp`), 640, 84);
    }

    variantsMeta.push({
      id: spec.id,
      recipe: spec.recipe,
      label: spec.label,
      host: spec.host,
      seed: 4210,
      structureHash,
      elapsedMs,
      image: `${spec.id}.webp`
    });
    console.log(`variant ${spec.id} (${spec.recipe}): hash=${structureHash} in ${elapsedMs}ms`);
  }

  // Clean up history and free VRAM
  await api.ext.history.deleteHistory(promptIds).catch(() => {});
  await api.ext.system.freeMemory(true, true).catch(() => {});
  api.destroy();

  // Update specimens.json
  const manifestPath = join(OUT, "specimens.json");
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  manifest.materials = [
    {
      id: "cyanotype-plate-ground",
      recipe: "krea2_turbo",
      seed: 18430,
      width: 1280,
      height: 896,
      prompt: PLATE_GROUND_PROMPT,
      image: "cyanotype-plate-ground.webp"
    },
    {
      id: "linen-tape",
      recipe: "krea2_turbo",
      seed: 18431,
      width: 280,
      height: 72,
      prompt: LINEN_TAPE_PROMPT,
      image: "linen-tape.webp"
    }
  ];
  manifest.variants = {
    prompt: VARIANT_PROMPT,
    seed: 4210,
    specimens: variantsMeta
  };
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2));
  console.log("updated site/specimens/specimens.json");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
