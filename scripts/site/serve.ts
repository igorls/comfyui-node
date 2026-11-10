/** Tiny static server for previewing _site locally. Usage: bun scripts/site/serve.ts [port] */
import { join, resolve, normalize } from "node:path";

const ROOT = resolve(import.meta.dir, "../../_site");
const port = Number(process.argv[2] || 4173);

Bun.serve({
  port,
  async fetch(req) {
    let path = decodeURIComponent(new URL(req.url).pathname);
    if (path.endsWith("/")) path += "index.html";
    const file = Bun.file(normalize(join(ROOT, path)));
    if (!file.name?.startsWith(ROOT) || !(await file.exists())) return new Response("Not found", { status: 404 });
    return new Response(file);
  }
});
console.log(`serving ${ROOT} on http://127.0.0.1:${port}/`);
