/**
 * Read the current theme from CSS variables, for components that draw on a
 * canvas or build SVG in code.
 */
const SERIES_COUNT = 6;

function readVar(style, name) {
  return style.getPropertyValue(`--${name}`).trim();
}

/**
 * @returns {{ bg: string, surface: string, text: string, muted: string,
 *   accent: string, accent2: string, line: string, series: string[],
 *   fontBody: string, fontMono: string }}
 */
export function themeColors() {
  const style = getComputedStyle(document.documentElement);
  return {
    bg: readVar(style, "o-bg"),
    surface: readVar(style, "o-surface"),
    text: readVar(style, "o-text"),
    muted: readVar(style, "o-muted"),
    accent: readVar(style, "o-accent"),
    accent2: readVar(style, "o-accent-2"),
    line: readVar(style, "o-line"),
    series: Array.from({ length: SERIES_COUNT }, (_, i) => readVar(style, `o-series-${i + 1}`)),
    fontBody: readVar(style, "o-font-body"),
    fontMono: readVar(style, "o-font-mono"),
  };
}
