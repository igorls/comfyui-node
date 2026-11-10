/**
 * Builds the GitHub Pages site into _site/:
 *   - copies site/ (landing page, assets, fonts, specimens)
 *   - renders the public guides in docs/*.md, plus CHANGELOG.md, into _site/docs/*.html
 *     with the accession-register sidebar.
 *
 * Usage: bun scripts/site/build.ts
 */
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { Marked, type Tokens } from "marked";

const ROOT = resolve(import.meta.dir, "../..");
const SRC = join(ROOT, "site");
const OUT = join(ROOT, "_site");
const REPO = "https://github.com/igorls/comfyui-node";
const pkg = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8"));

/** The public register. Internal design notes (research, plans, architecture drafts) stay off the site. */
const REGISTER: Array<{ section: string; guides: Array<{ file: string; title: string }> }> = [
  { section: "Start", guides: [
    { file: "getting-started.md", title: "Getting started" },
    { file: "workflow-guide.md", title: "Workflow guide" }
  ] },
  { section: "Agents", guides: [
    { file: "agent-workflow-guide.md", title: "AI agent guide (MCP)" }
  ] },
  { section: "Pools", guides: [
    { file: "workflow-pool.md", title: "WorkflowPool" },
    { file: "hash-routing-guide.md", title: "Hash-based routing" },
    { file: "hash-based-routing.md", title: "Hash routing reference" },
    { file: "queue-optimization.md", title: "Queue optimization" },
    { file: "execution-timeout.md", title: "Execution timeouts" },
    { file: "profiling.md", title: "Profiling" },
    { file: "multipool-profiling.md", title: "MultiWorkflowPool profiling" }
  ] },
  { section: "Operations", guides: [
    { file: "logging.md", title: "Event-based logging" },
    { file: "troubleshooting.md", title: "Troubleshooting" },
    { file: "websocket-idle-issue.md", title: "WebSocket idle connections" },
    { file: "migration-guide.md", title: "Migration guide" }
  ] },
  { section: "Contributing", guides: [
    { file: "testing.md", title: "Testing" },
    { file: "reconnection-tests.md", title: "Reconnection tests" }
  ] }
];

const flat = REGISTER.flatMap((s) => s.guides.map((g) => ({ ...g, section: s.section })));
const accession = (i: number) => `G-${String(i + 1).padStart(2, "0")}`;
const slug = (file: string) => file.replace(/\.md$/, "");
const publicFiles = new Set(flat.map((g) => g.file));

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const headingId = (text: string) =>
  text.toLowerCase().replace(/<[^>]+>/g, "").replace(/[`*_~]/g, "").replace(/[^\p{L}\p{N}\s-]/gu, "").trim().replace(/\s+/g, "-");

/** Rewrites links: public guides -> .html, everything else in the repo -> GitHub. */
function rewriteHref(href: string): string {
  if (/^(https?:|mailto:|#)/.test(href)) return href;
  const [path, hash = ""] = href.split("#");
  const anchor = hash ? `#${hash}` : "";
  const name = path.replace(/^\.\//, "");
  if (publicFiles.has(name)) return `${slug(name)}.html${anchor}`;
  if (/^\.\.\/CHANGELOG\.md$/.test(path)) return `changelog.html${anchor}`;
  if (/^\.\.\/README\.md$/.test(path)) return `../${anchor}`;
  if (path.startsWith("../")) return `${REPO}/blob/main/${path.slice(3)}${anchor}`;
  return `${REPO}/blob/main/docs/${name}${anchor}`;
}

function renderMarkdown(md: string) {
  const toc: Array<{ depth: number; text: string; id: string }> = [];
  const seen = new Map<string, number>();
  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      heading(this: any, token: Tokens.Heading) {
        const html = this.parser.parseInline(token.tokens);
        let id = headingId(token.text) || "section";
        const n = seen.get(id) ?? 0;
        seen.set(id, n + 1);
        if (n) id = `${id}-${n}`;
        if (token.depth === 2 || token.depth === 3) toc.push({ depth: token.depth, text: token.text.replace(/<[^>]+>/g, "").replace(/[`*~]/g, ""), id });
        if (token.depth === 1) return `<h1 class="doc__title">${html}</h1>\n`;
        return `<h${token.depth} id="${id}"><a class="anchor" href="#${id}" aria-hidden="true" tabindex="-1">§</a>${html}</h${token.depth}>\n`;
      },
      link(this: any, token: Tokens.Link) {
        const text = this.parser.parseInline(token.tokens);
        const href = rewriteHref(token.href);
        const ext = /^https?:/.test(href) && !href.startsWith(REPO) ? ' rel="noopener"' : "";
        return `<a href="${escapeHtml(href)}"${ext}>${text}</a>`;
      },
      code(token: Tokens.Code) {
        const lang = (token.lang || "").split(/\s/)[0];
        const label = lang ? `<span class="code__lang">${escapeHtml(lang)}</span>` : "";
        return `<figure class="code">${label}<pre><code${lang ? ` class="language-${escapeHtml(lang)}"` : ""}>${escapeHtml(token.text)}</code></pre></figure>\n`;
      },
      table(this: any, token: Tokens.Table) {
        const head = token.header.map((c) => `<th scope="col">${this.parser.parseInline(c.tokens)}</th>`).join("");
        const rows = token.rows.map((r) => `<tr>${r.map((c) => `<td>${this.parser.parseInline(c.tokens)}</td>`).join("")}</tr>`).join("\n");
        return `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>\n`;
      }
    }
  });
  const html = marked.parse(md) as string;
  return { html, toc };
}

function sidebar(activeFile: string | null) {
  let i = 0;
  const sections = REGISTER.map((s) => {
    const items = s.guides.map((g) => {
      const acc = accession(i++);
      const current = g.file === activeFile ? ' aria-current="page"' : "";
      return `<li><a href="${slug(g.file)}.html"${current}><span class="acc">${acc}</span>${escapeHtml(g.title)}</a></li>`;
    }).join("");
    return `<li class="reg__section"><p class="reg__head">${s.section}</p><ol>${items}</ol></li>`;
  }).join("");
  const cl = activeFile === "CHANGELOG.md" ? ' aria-current="page"' : "";
  return `<nav class="reg" aria-label="Guides register"><ol class="reg__sections">${sections}<li class="reg__section"><p class="reg__head">Releases</p><ol><li><a href="changelog.html"${cl}><span class="acc">R-01</span>Changelog</a></li></ol></li></ol></nav>`;
}

function page(opts: { title: string; acc: string; activeFile: string | null; body: string; toc?: Array<{ depth: number; text: string; id: string }>; source?: string; description?: string }) {
  const toc = opts.toc && opts.toc.length > 2
    ? `<aside class="doc__toc" aria-label="On this page"><p class="reg__head">On this page</p><ol>${opts.toc.map((t) => `<li class="d${t.depth}"><a href="#${t.id}">${escapeHtml(t.text)}</a></li>`).join("")}</ol></aside>`
    : "";
  const sourceLink = opts.source ? `<a href="${REPO}/blob/main/${opts.source}">Edit ${escapeHtml(opts.source)} on GitHub</a>` : `<a href="${REPO}">comfyui-node on GitHub</a>`;
  const source = `<p class="doc__source"><span>Acc. ${escapeHtml(opts.acc)}</span> · ${sourceLink}</p>`;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(opts.title)} · comfyui-node</title>
  <meta name="description" content="${escapeHtml(opts.description ?? `${opts.title}: comfyui-node documentation.`)}">
  <meta name="theme-color" content="#14306b">
  <link rel="icon" href="../assets/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="../fonts/fonts.css">
  <link rel="stylesheet" href="../assets/docs.css">
</head>
<body>
  <a class="skip" href="#doc">Skip to content</a>
  <header class="band">
    <a class="band__mark" href="../">comfyui-node</a>
    <nav class="band__links" aria-label="Primary">
      <a href="./"${opts.activeFile === null ? ' aria-current="page"' : ""}>Guides</a>
      <a href="../#register">API</a>
      <a href="changelog.html">Changelog</a>
      <a href="${REPO}">GitHub</a>
    </nav>
    <p class="band__ver">Acc. ${escapeHtml(opts.acc)} · v${pkg.version}</p>
  </header>
  <div class="shell">
    ${sidebar(opts.activeFile)}
    <main class="doc" id="doc">
      <article class="doc__body">${opts.body}</article>
      ${source}
    </main>
    ${toc}
  </div>
</body>
</html>
`;
}

// ---------------------------------------------------------------------------- build
await rm(OUT, { recursive: true, force: true });
await cp(SRC, OUT, { recursive: true });
await mkdir(join(OUT, "docs"), { recursive: true });

for (const [i, g] of flat.entries()) {
  const md = await readFile(join(ROOT, "docs", g.file), "utf8");
  const { html, toc } = renderMarkdown(md);
  await writeFile(join(OUT, "docs", `${slug(g.file)}.html`), page({ title: g.title, acc: accession(i), activeFile: g.file, body: html, toc, source: `docs/${g.file}` }));
}

{
  const md = await readFile(join(ROOT, "CHANGELOG.md"), "utf8");
  const { html, toc } = renderMarkdown(md);
  await writeFile(join(OUT, "docs", "changelog.html"), page({ title: "Changelog", acc: "R-01", activeFile: "CHANGELOG.md", body: html, toc: toc.filter((t) => t.depth === 2).slice(0, 14), source: "CHANGELOG.md", description: "Release notes for comfyui-node." }));
}

{
  let i = 0;
  const rows = REGISTER.map((s) => `<section class="index__section"><h2>${s.section}</h2><ol>${s.guides.map((g) => {
    const acc = accession(i++);
    return `<li><a href="${slug(g.file)}.html"><span class="acc">${acc}</span><span class="t">${escapeHtml(g.title)}</span></a></li>`;
  }).join("")}</ol></section>`).join("");
  const body = `<h1 class="doc__title">The register of guides.</h1>
<p class="index__lede">Every public guide for comfyui-node, numbered in reading order. Start with G-01; agent users can go straight to G-03.</p>
<div class="index">${rows}<section class="index__section"><h2>Releases</h2><ol><li><a href="changelog.html"><span class="acc">R-01</span><span class="t">Changelog</span></a></li></ol></section></div>`;
  await writeFile(join(OUT, "docs", "index.html"), page({ title: "Guides", acc: "G-00", activeFile: null, body, description: "The register of comfyui-node guides." }));
}

await writeFile(join(OUT, ".nojekyll"), "");
console.log(`built ${flat.length} guides + changelog + index into ${OUT}`);
