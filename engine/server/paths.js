/**
 * Repository paths and safe resolution of files that slides refer to.
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const DECKS_DIR = path.join(ROOT, "decks");
export const THEMES_DIR = path.join(ROOT, "themes");
export const SIMS_DIR = path.join(ROOT, "components", "sims");
export const TEMPLATES_DIR = path.join(ROOT, "engine", "templates");
export const OUTPUT_DIR = path.join(ROOT, ".orrery");

const DATA_PREFIX = "data/";
const EXAMPLES_DATA_PREFIX = "examples/data/";

/**
 * Join `relative` onto `base`, refusing paths that escape `base`.
 * @param {string} base absolute directory
 * @param {string} relative path inside it
 * @returns {string | null} absolute path, or null when it escapes
 */
export function safeJoin(base, relative) {
  const target = path.resolve(base, "." + path.sep + relative);
  return target === base || target.startsWith(base + path.sep) ? target : null;
}

/**
 * Resolve a repo-relative asset path. `data/x` falls back to `examples/data/x`
 * so decks work on a fresh clone before the author adds their own data.
 * @param {string} relative e.g. "data/training.csv"
 * @returns {{ file: string, fromExamples: boolean } | null}
 */
export function resolveAsset(relative) {
  const direct = safeJoin(ROOT, relative);
  if (direct && existsSync(direct)) {
    return { file: direct, fromExamples: false };
  }
  if (relative.startsWith(DATA_PREFIX)) {
    const fallback = safeJoin(ROOT, EXAMPLES_DATA_PREFIX + relative.slice(DATA_PREFIX.length));
    if (fallback && existsSync(fallback)) {
      return { file: fallback, fromExamples: true };
    }
  }
  return null;
}

/**
 * Absolute folder of a deck, or null when the name is not a plain folder name.
 * @param {string} name
 * @returns {string | null}
 */
export function deckDir(name) {
  return /^[a-z0-9][a-z0-9_-]*$/i.test(name) ? path.join(DECKS_DIR, name) : null;
}
