import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { loadDeck } from "../server/deck.js";
import { renderDeckPage } from "../server/page.js";
import { ROOT, resolveAsset } from "../server/paths.js";
import { themeFontCss } from "../server/theme.js";
import { requireDeck } from "./args.js";

export const summary = "Write a deck as a static website to share or host.";
export const usage = "build <deck> [--out dir]";
export const help = `${summary}

Writes dist/<deck>/ with the page, the engine, the fonts, the simulations and
only the data and media files the slides use. Host the folder anywhere static
(GitHub Pages, a lab server) or serve it locally with \`npx serve dist/<deck>\`.
Browsers block scripts on file:// pages, so open it through a web server.
No editor and no logo placeholder in the build.`;

const NODE_MODULES = path.join(ROOT, "node_modules");
const ASSET_ATTRIBUTE = /\b(?:src|data-background-image|data-background-video)="([^"]+)"/g;
const IS_EXTERNAL = /^(https?:|data:|\/\/)/;

const ENGINE_FILES = [
  ["engine/client", "engine/client"],
  ["engine/shared", "engine/shared"],
  ["components/sims", "components/sims"],
  [path.join(NODE_MODULES, "reveal.js/dist"), "vendor/reveal"],
  [path.join(NODE_MODULES, "katex/dist/katex.min.css"), "vendor/katex/katex.min.css"],
  [path.join(NODE_MODULES, "katex/dist/fonts"), "vendor/katex/fonts"],
];

function copy(from, to) {
  const source = path.isAbsolute(from) ? from : path.join(ROOT, from);
  mkdirSync(path.dirname(to), { recursive: true });
  cpSync(source, to, { recursive: true });
}

/** Copy each font package's folder (its CSS refers to ./files/). */
function copyFonts(deck, out) {
  const packages = new Set(themeFontCss(deck.theme).map((css) => path.dirname(css)));
  for (const pkg of packages) {
    copy(path.join(NODE_MODULES, pkg), path.join(out, "vendor/npm", pkg));
  }
}

/** Copy the data and media files the page refers to; return the missing ones. */
function copyAssets(html, out) {
  const missing = [];
  for (const [, ref] of html.matchAll(ASSET_ATTRIBUTE)) {
    if (IS_EXTERNAL.test(ref) || ref.startsWith("engine/") || ref.startsWith("vendor/")) {
      continue;
    }
    const found = resolveAsset(ref);
    if (found) {
      copy(found.file, path.join(out, ref));
    } else {
      missing.push(ref);
    }
  }
  return missing;
}

export async function run(args) {
  const deck = loadDeck(requireDeck(args, usage));
  const out = path.resolve(args.flags.out ?? path.join(ROOT, "dist", deck.name));
  if (existsSync(out)) {
    rmSync(out, { recursive: true });
  }
  mkdirSync(out, { recursive: true });

  const html = renderDeckPage(deck, { mode: "static" });
  writeFileSync(path.join(out, "index.html"), html);
  for (const [from, to] of ENGINE_FILES) {
    copy(from, path.join(out, to));
  }
  copyFonts(deck, out);
  const missing = copyAssets(html, out);

  for (const ref of missing) {
    console.warn(`missing file, not copied: ${ref}`);
  }
  console.log(`Built ${path.relative(process.cwd(), out) || out}/index.html`);
  console.log(`Try it: npx serve ${path.relative(process.cwd(), out) || out}`);
}
