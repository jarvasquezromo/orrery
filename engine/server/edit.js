/**
 * Changes to a deck: write, add, duplicate, delete and move slides, and set
 * the theme. Used by the browser editor (through the API) and by the CLI, so
 * both make exactly the same changes.
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { LAYOUTS } from "../shared/layouts.js";
import { loadDeck, slidePath, updateConfig } from "./deck.js";
import { OUTPUT_DIR, TEMPLATES_DIR } from "./paths.js";
import { PART_OPERATIONS } from "./parts.js";
import { formatSlideFile, parseSlideFile } from "./slide.js";
import { loadPreset } from "./theme.js";

const MAX_SLUG = 32;

/**
 * "Why muscles?" -> "why-muscles".
 * @param {string} text
 */
export function slugify(text) {
  const slug = String(text)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, MAX_SLUG);
  return slug || "slide";
}

function uniqueFile(deck, base) {
  let file = `${base}.md`;
  for (let i = 2; existsSync(slidePath(deck, file)); i += 1) {
    file = `${base}-${i}.md`;
  }
  return file;
}

function insertInList(deck, file, afterFile) {
  updateConfig(deck, (doc) => {
    const list = doc.get("slides")?.toJSON?.() ?? [];
    const at = afterFile ? list.indexOf(afterFile) + 1 : list.length;
    list.splice(at > 0 ? at : list.length, 0, file);
    doc.set("slides", list);
  });
}

/**
 * Save one slide.
 * @param {string} deck
 * @param {string} file
 * @param {{ source?: string, meta?: object, body?: string }} content
 */
export function writeSlide(deck, file, { source, meta, body }) {
  const target = slidePath(deck, file);
  if (!target || !existsSync(target)) {
    throw new Error(`No slide "${file}" in deck "${deck}"`);
  }
  writeFileSync(target, source ?? formatSlideFile(meta ?? {}, body ?? ""));
  return target;
}

/**
 * Change one part of a slide (move, reset, text, delete, style, add a box).
 * Only the slide's body changes; its settings block stays byte for byte.
 * @param {string} deck
 * @param {string} file
 * @param {{ op: string, offset?: number, rect?: object, text?: string, style?: string }} input
 * @returns {string} the slide file's path
 */
export function changePart(deck, file, input) {
  const target = slidePath(deck, file);
  const operation = PART_OPERATIONS[input.op];
  if (!target || !existsSync(target)) {
    throw new Error(`No slide "${file}" in deck "${deck}"`);
  }
  if (!operation) {
    throw new Error(`Unknown part operation "${input.op}"`);
  }
  const source = readFileSync(target, "utf8");
  const { body, bodyStart } = parseSlideFile(source);
  writeFileSync(target, source.slice(0, bodyStart) + operation(body, input));
  return target;
}

/**
 * Add a slide from a layout's starter file.
 * @param {string} deck
 * @param {{ layout?: string, title?: string, after?: string }} options
 * @returns {string} the new file name
 */
export function addSlide(deck, { layout = "content", title, after } = {}) {
  if (!LAYOUTS[layout]) {
    throw new Error(`Unknown layout "${layout}"`);
  }
  const starter = readFileSync(path.join(TEMPLATES_DIR, "layouts", `${layout}.md`), "utf8");
  const file = uniqueFile(deck, slugify(title ?? layout));
  const source = title ? starter.replace(/^title: .*$/m, `title: ${title}`) : starter;
  writeFileSync(slidePath(deck, file), source);
  insertInList(deck, file, after);
  return file;
}

/**
 * Copy a slide right after itself.
 * @param {string} deck
 * @param {string} file
 */
export function duplicateSlide(deck, file) {
  const copy = uniqueFile(deck, path.basename(file, ".md"));
  copyFileSync(slidePath(deck, file), slidePath(deck, copy));
  insertInList(deck, copy, file);
  return copy;
}

/**
 * Remove a slide from the deck. The file goes to .orrery/trash/, not away.
 * @param {string} deck
 * @param {string} file
 */
export function deleteSlide(deck, file) {
  const trash = path.join(OUTPUT_DIR, "trash", deck);
  mkdirSync(trash, { recursive: true });
  renameSync(slidePath(deck, file), path.join(trash, `${Date.now()}-${file}`));
  updateConfig(deck, (doc) => {
    const list = doc.get("slides")?.toJSON?.() ?? [];
    doc.set(
      "slides",
      list.filter((name) => name !== file),
    );
  });
}

/**
 * Move a slide to a new position (0-based).
 * @param {string} deck
 * @param {string} file
 * @param {number} to
 */
export function moveSlide(deck, file, to) {
  updateConfig(deck, (doc) => {
    const list = (doc.get("slides")?.toJSON?.() ?? []).filter((name) => name !== file);
    list.splice(Math.max(0, Math.min(to, list.length)), 0, file);
    doc.set("slides", list);
  });
}

function changedKeys(values = {}, preset = {}) {
  return Object.fromEntries(
    Object.entries(values).filter(
      ([key, value]) => JSON.stringify(value) !== JSON.stringify(preset[key]),
    ),
  );
}

/**
 * Set the deck's theme: a preset name plus only the values that differ from it.
 * @param {string} deck
 * @param {{ name: string, mode?: string, colors?: object, fonts?: object, shape?: object }} theme
 */
export function setTheme(deck, { name, mode, colors, fonts, shape }) {
  const preset = loadPreset(name);
  const overrides = {
    colors: changedKeys(colors, preset.colors),
    fonts: changedKeys(fonts, preset.fonts),
    shape: changedKeys(shape, preset.shape),
  };
  const kept = Object.entries(overrides).filter(([, value]) => Object.keys(value).length > 0);
  if (mode && mode !== preset.mode) {
    kept.unshift(["mode", mode]);
  }
  updateConfig(deck, (doc) => {
    doc.set("theme", kept.length ? { name, ...Object.fromEntries(kept) } : name);
  });
}

/**
 * Index of a slide in the deck, for the API's answers.
 * @param {string} deck
 * @param {string} file
 */
export function slideIndex(deck, file) {
  return loadDeck(deck).slides.findIndex((slide) => slide.file === file);
}
