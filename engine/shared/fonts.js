/**
 * Fonts a theme may use. Each one is bundled from npm (SIL Open Font License),
 * so decks work offline. To add a font: install its @fontsource package and
 * add an entry here.
 */
export const FONTS = {
  Inter: {
    family: "'Inter Variable', system-ui, sans-serif",
    css: ["@fontsource-variable/inter/index.css"],
  },
  "IBM Plex Sans": {
    family: "'IBM Plex Sans', system-ui, sans-serif",
    css: [
      "@fontsource/ibm-plex-sans/400.css",
      "@fontsource/ibm-plex-sans/400-italic.css",
      "@fontsource/ibm-plex-sans/600.css",
      "@fontsource/ibm-plex-sans/700.css",
    ],
  },
  "Source Serif 4": {
    family: "'Source Serif 4 Variable', Georgia, serif",
    css: ["@fontsource-variable/source-serif-4/index.css"],
  },
  Fraunces: {
    family: "'Fraunces Variable', Georgia, serif",
    css: ["@fontsource-variable/fraunces/index.css"],
  },
  "JetBrains Mono": {
    family: "'JetBrains Mono Variable', ui-monospace, monospace",
    css: ["@fontsource-variable/jetbrains-mono/index.css"],
  },
  System: {
    family: "system-ui, -apple-system, 'Segoe UI', sans-serif",
    css: [],
  },
};

export const FONT_NAMES = Object.keys(FONTS);

/**
 * @param {string} name
 * @returns {{ family: string, css: string[] }}
 */
export function fontFor(name) {
  return FONTS[name] ?? FONTS.System;
}
