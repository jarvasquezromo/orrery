/**
 * JSON API used by the browser editor and the theme picker.
 * Every change goes through edit.js, the same code the CLI uses.
 */
import { LAYOUTS, SPECIAL_BLOCKS } from "../shared/layouts.js";
import { listDecks, loadDeck, slidePath } from "./deck.js";
import { addSlide, deleteSlide, duplicateSlide, moveSlide, setTheme, writeSlide } from "./edit.js";
import { FONTS } from "../shared/fonts.js";
import { renderSlides } from "./page.js";
import { listThemes, loadPreset } from "./theme.js";

const MAX_BODY_BYTES = 2_000_000;

/**
 * Read a JSON request body.
 * @param {import("node:http").IncomingMessage} req
 */
export function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error("Request too large"));
      } else {
        chunks.push(chunk);
      }
    });
    req.on("end", () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {});
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
  });
}

function deckJson(name) {
  const deck = loadDeck(name);
  return {
    name,
    config: deck.config,
    theme: deck.theme,
    slides: deck.slides.map(({ file, meta, body, missing }) => ({ file, meta, body, missing })),
  };
}

const SLIDE_ACTIONS = {
  add: (deck, input) => addSlide(deck, input),
  duplicate: (deck, input) => duplicateSlide(deck, input.file),
  delete: (deck, input) => deleteSlide(deck, input.file),
  move: (deck, input) => moveSlide(deck, input.file, Number(input.to)),
};

function saveSlide({ name, file, input, client, hooks }) {
  hooks.markWrite(slidePath(name, file), client);
  writeSlide(name, file, input);
  const deck = loadDeck(name);
  const index = deck.slides.findIndex((slide) => slide.file === file);
  return { index, html: renderSlides(deck, "dev")[index] };
}

function changeSlides({ name, input }) {
  const action = SLIDE_ACTIONS[input.action];
  if (!action) {
    throw new Error(`Unknown slide action "${input.action}"`);
  }
  return { file: action(name, input) ?? input.file };
}

/** "METHOD resource/sub" -> handler. `name` and `file` come from the URL. */
const ROUTES = {
  "GET meta": () => ({
    layouts: LAYOUTS,
    blocks: SPECIAL_BLOCKS,
    fonts: FONTS,
    decks: listDecks(),
  }),
  "GET themes": () => listThemes().map((id) => loadPreset(id)),
  "GET deck": ({ name }) => deckJson(name),
  "PUT deck/slide": saveSlide,
  "POST deck/slides": changeSlides,
  "PUT deck/theme": ({ name, input }) => {
    setTheme(name, input);
    return { ok: true };
  },
};

/**
 * Handle /api/... requests. Returns false when the route is not an API route.
 * @param {import("node:http").IncomingMessage} req
 * @param {URL} url
 * @param {{ markWrite: (file: string, client: string) => void }} hooks
 * @returns {Promise<object | false>} JSON to send
 */
export async function handleApi(req, url, hooks) {
  const parts = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
  if (parts[0] !== "api") {
    return false;
  }
  const [, resource, name, sub, file] = parts;
  const handler = ROUTES[`${req.method} ${sub ? `${resource}/${sub}` : resource}`];
  if (!handler) {
    throw new Error(`Unknown API route ${req.method} ${url.pathname}`);
  }
  const input = req.method === "GET" ? {} : await readJson(req);
  const client = req.headers["x-orrery-client"] ?? "";
  return handler({ name, file, input, client, hooks });
}
