/**
 * Theme -> CSS custom properties. Pure, so the server (page render) and the
 * theme picker (live preview) produce exactly the same variables.
 */
import { fontFor } from "./fonts.js";

const SERIES_COUNT = 6;

/**
 * @param {{ mode?: string, colors: object, fonts: object, shape: object }} theme
 * @returns {Record<string, string | number>}
 */
export function themeVariables({ colors, fonts, shape }) {
  const series = colors.series ?? [];
  const vars = {
    "o-bg": colors.background,
    "o-surface": colors.surface,
    "o-text": colors.text,
    "o-muted": colors.muted,
    "o-accent": colors.accent,
    "o-accent-2": colors.accent_2,
    "o-line": colors.line,
    "o-font-heading": fontFor(fonts.heading).family,
    "o-font-body": fontFor(fonts.body).family,
    "o-font-mono": fontFor(fonts.mono).family,
    "o-radius": `${shape.radius ?? 0}px`,
    "o-heading-weight": shape.heading_weight ?? 650,
    "o-heading-case": shape.heading_case ?? "none",
  };
  for (let i = 0; i < SERIES_COUNT; i += 1) {
    vars[`o-series-${i + 1}`] = series[i] ?? colors.accent;
  }
  return vars;
}

/**
 * @param {{ mode?: string, colors: object, fonts: object, shape: object }} theme
 * @returns {string} a `:root { ... }` rule
 */
export function themeToCss(theme) {
  const body = Object.entries(themeVariables(theme))
    .map(([key, value]) => `  --${key}: ${value};`)
    .join("\n");
  return `:root {\n${body}\n  color-scheme: ${theme.mode === "light" ? "light" : "dark"};\n}`;
}

/**
 * The font stylesheets a theme needs, as paths inside node_modules.
 * @param {{ fonts: object }} theme
 * @returns {string[]}
 */
export function themeFontCss(theme) {
  const names = new Set([theme.fonts.heading, theme.fonts.body, theme.fonts.mono]);
  return [...names].flatMap((name) => fontFor(name).css);
}
