/**
 * Live reload: watch the folders authors and AIs edit, and tell open pages
 * through server-sent events. A change made by one browser's editor is
 * tagged with that browser's id, so it does not reload itself.
 */
import { existsSync, watch } from "node:fs";
import path from "node:path";
import { ROOT } from "./paths.js";

const WATCHED = ["decks", "themes", "components", "data", "examples", "media", "engine"];
const DEBOUNCE_MS = 120;
const OWN_WRITE_MS = 1500;

export function createLiveReload() {
  const clients = new Set();
  const ownWrites = new Map();
  let pending = new Map();
  let timer = null;

  const flush = () => {
    for (const [file, origin] of pending) {
      const message = `data: ${JSON.stringify({ file, origin })}\n\n`;
      for (const res of clients) {
        res.write(message);
      }
    }
    pending = new Map();
  };

  const onChange = (relative) => {
    if (!relative || !WATCHED.includes(relative.split(path.sep)[0])) {
      return;
    }
    const absolute = path.join(ROOT, relative);
    const own = ownWrites.get(absolute);
    pending.set(relative, own && Date.now() - own.at < OWN_WRITE_MS ? own.client : "");
    clearTimeout(timer);
    timer = setTimeout(flush, DEBOUNCE_MS);
  };

  const watchers = WATCHED.filter((folder) => existsSync(path.join(ROOT, folder))).map((folder) =>
    watch(path.join(ROOT, folder), { recursive: true }, (_, file) =>
      onChange(file ? path.join(folder, file) : folder),
    ),
  );

  return {
    /** Remember that a browser is about to write `file`. */
    markWrite(file, client) {
      if (file) {
        ownWrites.set(file, { client, at: Date.now() });
      }
    },
    /** Attach an SSE response. */
    connect(res) {
      res.writeHead(200, {
        "content-type": "text/event-stream",
        "cache-control": "no-cache",
        connection: "keep-alive",
      });
      res.write("retry: 1000\n\n");
      clients.add(res);
      res.on("close", () => clients.delete(res));
    },
    close() {
      for (const watcher of watchers) {
        watcher.close();
      }
      for (const res of clients) {
        res.end();
      }
    },
  };
}
