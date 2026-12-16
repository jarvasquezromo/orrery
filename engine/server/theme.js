/**
 * Themes: load a preset from themes/ and apply a deck's overrides. Turning a
 * theme into CSS lives in engine/shared/theme-css.js, shared with the picker.
 * Slides and components never hard-code a color or a font; they read the
 * theme's CSS variables.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { THEMES_DIR } from "./paths.js";

export { themeFontCss, themeToCss } from "../shared/theme-css.js";

export const DEFAULT_THEME = "midnight";

/**
 * Names of the themes in themes/.
 * @returns {string[]}
 */
export function listThemes() {
  return readdirSync(THEMES_DIR)
    .filter((file) => file.endsWith(".yaml"))
    .map((file) => path.basename(file, ".yaml"))
    .sort();
}

/**
 * Read one preset.
 * @param {string} name
 */
export function loadPreset(name) {
  if (!listThemes().includes(name)) {
    throw new Error(`Unknown theme "${name}". Available: ${listThemes().join(", ")}`);
  }
  const preset = YAML.parse(readFileSync(path.join(THEMES_DIR, `${name}.yaml`), "utf8"));
  return { id: name, ...preset };
}

/**
 * A deck's `theme` setting is either a preset name or
 * `{ name, colors, fonts, shape }` with overrides on top of the preset.
 * @param {string | object | undefined} setting
 */
export function resolveTheme(setting) {
  const spec = typeof setting === "string" ? { name: setting } : (setting ?? {});
  const preset = loadPreset(spec.name ?? DEFAULT_THEME);
  return {
    ...preset,
    mode: spec.mode ?? preset.mode,
    colors: { ...preset.colors, ...spec.colors },
    fonts: { ...preset.fonts, ...spec.fonts },
    shape: { ...preset.shape, ...spec.shape },
  };
}
