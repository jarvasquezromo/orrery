/**
 * The local server behind `orrery dev`: serves decks, their assets and the
 * editing API, and pushes live reloads. It listens on localhost only.
 */
import { createReadStream, existsSync, statSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { handleApi } from "./api.js";
import { listDecks, loadDeck } from "./deck.js";
import { escapeHtml, renderDeckPage } from "./page.js";
import { ROOT, resolveAsset, safeJoin } from "./paths.js";
import { createLiveReload } from "./watch.js";

const NODE_MODULES = path.join(ROOT, "node_modules");

/** URL prefix -> folder. Only these are served. */
const MOUNTS = [
  ["vendor/reveal/", path.join(NODE_MODULES, "reveal.js", "dist")],
  ["vendor/katex/", path.join(NODE_MODULES, "katex", "dist")],
  ["vendor/npm/@fontsource-variable/", path.join(NODE_MODULES, "@fontsource-variable")],
  ["vendor/npm/@fontsource/", path.join(NODE_MODULES, "@fontsource")],
];
const PUBLIC_FOLDERS = [
  "engine/client/",
  "engine/shared/",
  "components/",
  "decks/",
  "examples/",
  "media/",
  "data/",
];

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
};

function sendFile(res, file) {
  res.writeHead(200, {
    "content-type": MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream",
    "cache-control": "no-store",
  });
  createReadStream(file).pipe(res);
}

function send(res, status, body, type = "text/html; charset=utf-8") {
  res.writeHead(status, { "content-type": type, "cache-control": "no-store" });
  res.end(body);
}

/**
 * Find the file for a static URL path, or null.
 * @param {string} relative URL path without the leading slash
 */
export function staticFile(relative) {
  for (const [prefix, folder] of MOUNTS) {
    if (relative.startsWith(prefix)) {
      return safeJoin(folder, relative.slice(prefix.length));
    }
  }
  if (!PUBLIC_FOLDERS.some((folder) => relative.startsWith(folder))) {
    return null;
  }
  return resolveAsset(relative)?.file ?? null;
}

function homePage() {
  const links = listDecks()
    .map((name) => {
      const n = escapeHtml(name);
      return `<li><a href="/deck/${n}/">${n}</a> · <a href="/deck/${n}/theme">theme</a></li>`;
    })
    .join("");
  return `<!doctype html><meta charset="utf-8"><title>Orrery</title>
<style>body{font:18px system-ui;max-width:640px;margin:80px auto;line-height:1.6}</style>
<h1>Orrery</h1><p>Your decks:</p><ul>${links || "<li>None yet. Run <code>orrery new my-talk</code>.</li>"}</ul>`;
}

/**
 * A deck page lives at /deck/<name>/ and loads everything relative to it, the
 * same shape as a shared build. So /deck/<name>/<path> means /<path>.
 * @param {string} relative
 */
export function stripDeckPrefix(relative) {
  const match = relative.match(/^deck\/[\w-]+\/(.+)$/);
  return match && match[1] !== "theme" ? match[1] : relative;
}

async function route(req, res, url, live) {
  const relative = stripDeckPrefix(decodeURIComponent(url.pathname).replace(/^\/+/, ""));
  url.pathname = `/${relative}`;
  if (relative === "") {
    return send(res, 200, homePage());
  }
  if (relative === "events") {
    return live.connect(res);
  }
  const api = await handleApi(req, url, live);
  if (api !== false) {
    return send(res, 200, JSON.stringify(api), MIME[".json"]);
  }

  const deckRoute = relative.match(/^deck\/([\w-]+)(\/(theme)?)?$/);
  if (deckRoute && !deckRoute[2]) {
    res.writeHead(302, { location: `/deck/${deckRoute[1]}/` });
    return res.end();
  }
  if (deckRoute?.[3]) {
    return sendFile(res, path.join(ROOT, "engine/client/theme-picker.html"));
  }
  if (deckRoute) {
    return send(res, 200, renderDeckPage(loadDeck(deckRoute[1]), { mode: "dev" }));
  }

  const file = staticFile(relative);
  if (file && existsSync(file) && statSync(file).isFile()) {
    return sendFile(res, file);
  }
  return send(res, 404, `Not found: ${escapeHtml(relative)}`, "text/plain; charset=utf-8");
}

/**
 * Start the dev server.
 * @param {{ port?: number }} options
 * @returns {Promise<{ url: string, close: () => void }>}
 */
export function startServer({ port = 4321 } = {}) {
  const live = createLiveReload();
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    route(req, res, url, live).catch((error) => {
      send(res, 400, JSON.stringify({ error: error.message }), MIME[".json"]);
    });
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => {
      const close = () => {
        live.close();
        server.close();
      };
      resolve({ url: `http://localhost:${server.address().port}`, close });
    });
  });
}
