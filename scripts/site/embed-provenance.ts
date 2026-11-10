/**
 * Embeds provenance into every shipping specimen raster: the exact ComfyUI prompt plus the
 * render parameters from specimens.json. Usage: bun scripts/site/embed-provenance.ts <impeccable-cli>
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const cli = process.argv[2];
if (!cli) throw new Error("pass the impeccable CLI path");
const ROOT = resolve(import.meta.dir, "../..");
const DIR = join(ROOT, "site/specimens");
const TMP = join(ROOT, ".impeccable/specimen-tmp");
await mkdir(TMP, { recursive: true });
const m = JSON.parse(await readFile(join(DIR, "specimens.json"), "utf8"));
const origin = `Rendered by ${m.library} on ComfyUI ${m.comfyui} (${m.gpu}), recipe krea2_turbo, via scripts/site/render-specimens.ts on ${m.generatedAt}.`;

const jobs: Array<[string, string]> = [];
for (const s of m.hero.specimens) {
  const base = `${origin} SDK api.run(Workflow). seed ${s.seed}, sampler ${s.sampler}, scheduler ${s.scheduler}, ${s.steps} steps, ${s.width}x${s.height}. Prompt: ${m.hero.prompt}`;
  jobs.push([s.image, base]);
  s.frames.forEach((f: string) => jobs.push([f, `WebSocket preview frame (b_preview_meta) of the render below. ${base}`]));
}
for (const s of m.series.specimens) jobs.push([s.image, `${origin} MCP comfy_generate count 4, seedPolicy sequential, seed ${s.seed}. Prompt: ${m.series.prompt}`]);
jobs.push([m.revision.parent.image, `${origin} MCP comfy_generate parent run, seed ${m.revision.parent.seed}. Prompt: ${m.revision.parentPrompt}`]);
jobs.push([m.revision.child.image, `${origin} MCP comfy_revise child run, seedPolicy keep, seed ${m.revision.child.seed}. Prompt: ${m.revision.childPrompt}`]);

for (const mat of m.materials ?? []) {
  jobs.push([
    mat.image,
    `Rendered by ${m.library} on ComfyUI ${m.comfyui} (${m.gpu}), recipe ${mat.recipe}, seed ${mat.seed}, ${mat.width}x${mat.height}, via scripts/site/render-material-assets.ts. Prompt: ${mat.prompt}`
  ]);
}
for (const v of m.variants?.specimens ?? []) {
  jobs.push([
    v.image,
    `Rendered by ${m.library} on ComfyUI ${m.comfyui} (${m.gpu}), recipe ${v.recipe}, structureHash ${v.structureHash}, seed ${v.seed}, ${v.elapsedMs}ms, via scripts/site/render-material-assets.ts. Prompt: ${m.variants.prompt}`
  ]);
}

for (const [file, prompt] of jobs) {
  const pf = join(TMP, `${file}.prompt.txt`);
  await writeFile(pf, prompt);
  const r = spawnSync(cli, ["embed-prompt", join(DIR, file), "--prompt-file", pf], { shell: true, encoding: "utf8" });
  console.log(file, r.status === 0 ? "ok" : `FAILED ${r.stderr || r.stdout}`);
}
