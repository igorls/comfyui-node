/**
 * Downloads the site's typefaces (latin subset, woff2) from Google Fonts into site/fonts
 * so the published page self-hosts every font. Run once; the files are committed.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";

const OUT = resolve(import.meta.dir, "../../site/fonts");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";

const FAMILIES: Array<{ css: string; slug: string }> = [
  { css: "Bodoni+Moda:ital,opsz,wght@0,6..96,400..900;1,6..96,400..900", slug: "bodoni-moda" },
  { css: "Hanken+Grotesk:ital,wght@0,300..800;1,300..800", slug: "hanken-grotesk" },
  { css: "JetBrains+Mono:ital,wght@0,400..700;1,400..700", slug: "jetbrains-mono" }
];

await mkdir(OUT, { recursive: true });
let faceCss = "";
for (const fam of FAMILIES) {
  const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${fam.css}&display=swap`, { headers: { "User-Agent": UA } })).text();
  // keep only the latin block of each @font-face
  const blocks = css.split("/*").filter((b) => b.startsWith(" latin */"));
  for (const block of blocks) {
    const style = /font-style:\s*(\w+)/.exec(block)![1];
    const url = /url\((https:[^)]+\.woff2)\)/.exec(block)![1];
    const file = `${fam.slug}-${style}.woff2`;
    const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
    await writeFile(join(OUT, file), buf);
    const rule = block.slice(block.indexOf("@font-face")).replace(/url\([^)]+\)/, `url("../fonts/${file}")`);
    faceCss += rule.trim() + "\n";
    console.log(`${file} ${buf.length} bytes`);
  }
}
await writeFile(join(OUT, "fonts.css"), faceCss);
console.log(faceCss);
