/**
 * Color helpers shared by the server, the browser and the checks.
 * No dependencies, so the same file runs in Node and in the page.
 */

/** WCAG 2.1 minimum contrast for body text. */
export const MIN_CONTRAST_TEXT = 4.5;
/** WCAG 2.1 minimum contrast for large text (24px+, or 19px+ bold, at 1x). */
export const MIN_CONTRAST_LARGE = 3;

/**
 * Parse "#rgb", "#rrggbb" or "rgb(a)(r, g, b[, a])" into channels 0-255.
 * @param {string} value
 * @returns {{ r: number, g: number, b: number, a: number } | null}
 */
export function parseColor(value) {
  const text = String(value).trim();
  const hex = text.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const digits = hex[1].length === 3 ? [...hex[1]].map((d) => d + d).join("") : hex[1];
    const n = parseInt(digits, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 };
  }
  const rgb = text.match(/^rgba?\(([^)]+)\)$/i);
  if (!rgb) {
    return null;
  }
  const [r, g, b, a = 1] = rgb[1]
    .split(/[\s,/]+/)
    .filter(Boolean)
    .map(Number);
  return { r, g, b, a };
}

/**
 * Relative luminance as defined by WCAG.
 * @param {{ r: number, g: number, b: number }} color
 */
export function luminance({ r, g, b }) {
  const channel = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/**
 * Contrast ratio between two colors, from 1 (none) to 21 (black on white).
 * @param {string} foreground
 * @param {string} background
 * @returns {number | null}
 */
export function contrast(foreground, background) {
  const fg = parseColor(foreground);
  const bg = parseColor(background);
  if (!fg || !bg) {
    return null;
  }
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Check the color pairs of a theme that people read.
 * @param {{ background: string, surface: string, text: string, muted: string, accent: string }} colors
 * @returns {{ pair: string, ratio: number, min: number, ok: boolean }[]}
 */
export function themeContrastReport(colors) {
  const pairs = [
    ["text on background", colors.text, colors.background, MIN_CONTRAST_TEXT],
    ["muted on background", colors.muted, colors.background, MIN_CONTRAST_TEXT],
    ["text on surface", colors.text, colors.surface, MIN_CONTRAST_TEXT],
    ["accent on background", colors.accent, colors.background, MIN_CONTRAST_LARGE],
  ];
  return pairs.map(([pair, fg, bg, min]) => {
    const ratio = contrast(fg, bg) ?? 0;
    return { pair, ratio: Math.round(ratio * 10) / 10, min, ok: ratio >= min };
  });
}
