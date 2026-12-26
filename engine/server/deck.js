/**
 * A deck: decks/<name>/deck.yaml lists the slides in order and holds the
 * deck settings; each slide is a file in decks/<name>/slides/.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { DECKS_DIR, deckDir } from "./paths.js";
import { parseSlideFile } from "./slide.js";
import { resolveTheme } from "./theme.js";

const CONFIG_FILE = "deck.yaml";
const SLIDES_FOLDER = "slides";
const SLIDE_FILE = /^[\w.-]+\.md$/;

/**
 * Names of all decks.
 * @returns {string[]}
 */
export function listDecks() {
  if (!existsSync(DECKS_DIR)) {
    return [];
  }
  return readdirSync(DECKS_DIR, { withFileTypes: true })
    .filter(
      (entry) => entry.isDirectory() && existsSync(path.join(DECKS_DIR, entry.name, CONFIG_FILE)),
    )
    .map((entry) => entry.name)
    .sort();
}

function requireDeckDir(name) {
  const dir = deckDir(name);
  if (!dir || !existsSync(path.join(dir, CONFIG_FILE))) {
    throw new Error(`No deck "${name}". Decks: ${listDecks().join(", ") || "none yet"}`);
  }
  return dir;
}

/**
 * Absolute path of a slide file, or null for an invalid name.
 * @param {string} deck
 * @param {string} file
 */
export function slidePath(deck, file) {
  if (!SLIDE_FILE.test(file)) {
    return null;
  }
  return path.join(requireDeckDir(deck), SLIDES_FOLDER, file);
}

/**
 * Read deck.yaml as a YAML document, so edits keep the author's comments.
 * @param {string} deck
 */
export function readConfigDocument(deck) {
  const file = path.join(requireDeckDir(deck), CONFIG_FILE);
  return YAML.parseDocument(readFileSync(file, "utf8"));
}

/**
 * Change deck.yaml through a callback that edits the YAML document.
 * @param {string} deck
 * @param {(doc: YAML.Document) => void} edit
 */
export function updateConfig(deck, edit) {
  const doc = readConfigDocument(deck);
  edit(doc);
  writeFileSync(path.join(requireDeckDir(deck), CONFIG_FILE), doc.toString());
}

/**
 * Load a deck with its slides, in order.
 * @param {string} name
 */
export function loadDeck(name) {
  const dir = requireDeckDir(name);
  const config = readConfigDocument(name).toJS() ?? {};
  const files = config.slides ?? [];
  const slides = files.map((file) => {
    const full = path.join(dir, SLIDES_FOLDER, file);
    if (!existsSync(full)) {
      return { file, missing: true, meta: {}, body: "", source: "" };
    }
    const source = readFileSync(full, "utf8");
    return { file, missing: false, source, ...parseSlideFile(source) };
  });
  return { name, dir, config, slides, theme: resolveTheme(config.theme) };
}

/**
 * Slide files in the folder that deck.yaml does not list.
 * @param {ReturnType<typeof loadDeck>} deck
 * @returns {string[]}
 */
export function unlistedSlides(deck) {
  const listed = new Set(deck.slides.map((slide) => slide.file));
  const folder = path.join(deck.dir, SLIDES_FOLDER);
  if (!existsSync(folder)) {
    return [];
  }
  return readdirSync(folder).filter((file) => SLIDE_FILE.test(file) && !listed.has(file));
}
