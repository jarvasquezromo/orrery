/**
 * Turn a loaded deck into the HTML page the browser shows.
 *
 * Modes:
 * - "dev": served by `orrery dev`; editing, theme picker and logo placeholder on.
 * - "static": written by `orrery build` for sharing; no editing, no placeholder.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { renderBody } from "./slide.js";
import { TEMPLATES_DIR } from "./paths.js";
import { themeFontCss, themeToCss } from "./theme.js";

const TEMPLATE = path.join(TEMPLATES_DIR, "deck.html");
const VIDEO = /\.(mp4|webm|mov)$/i;

/**
 * @param {string} text
 */
export function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function backgroundAttributes(meta) {
  if (!meta.background) {
    return "";
  }
  const src = escapeHtml(meta.background);
  const dim = Number(meta.background_dim ?? 0.45);
  const media = VIDEO.test(meta.background)
    ? `data-background-video="${src}" data-background-video-loop data-background-video-muted`
    : `data-background-image="${src}"`;
  return `${media} data-background-opacity="${1 - dim}"`;
}

function logoHtml(logo, mode) {
  if (logo) {
    return `<img class="o-logo" src="${escapeHtml(logo)}" alt="">`;
  }
  if (mode !== "dev") {
    return "";
  }
  return '<span class="o-logo o-logo--placeholder" title="Set logo: in deck.yaml">Your logo</span>';
}

function footerHtml({ meta, number, section, logo }) {
  if (meta.footer === false) {
    return "";
  }
  return `<footer class="o-footer">${logo}<span class="o-footer__section">${escapeHtml(
    section,
  )}</span><span class="o-footer__number">${number}</span></footer>`;
}

/**
 * HTML for every slide, with numbering and the running chapter label.
 * @param {ReturnType<import("./deck.js").loadDeck>} deck
 * @param {string} mode
 */
export function renderSlides(deck, mode) {
  const logo = logoHtml(deck.config.logo, mode);
  let section = "";
  let main = 0;
  let backup = 0;
  return deck.slides.map((slide) => {
    const meta = slide.meta;
    if (meta.section) {
      section = meta.section;
    }
    const number = meta.backup ? `B${(backup += 1)}` : String((main += 1));
    const layout = meta.layout ?? "content";
    const { html, notes } = renderBody(slide.body, layout);
    const classes = ["o-slide", `o-layout--${layout}`, meta.class].filter(Boolean).join(" ");
    const extra = [
      meta.side ? `data-side="${escapeHtml(meta.side)}"` : "",
      meta.split ? `style="--o-split: ${escapeHtml(splitColumns(meta.split))}"` : "",
      meta.time ? `data-timing="${Number(meta.time)}"` : "",
      backgroundAttributes(meta),
    ].join(" ");
    return `<section class="${classes}" data-file="${escapeHtml(slide.file)}" data-layout="${layout}" ${extra}>
<div class="o-frame">${html}</div>
${footerHtml({ meta, number, section, logo })}
${notes ? `<aside class="notes">${notes}</aside>` : ""}
</section>`;
  });
}

/**
 * "40/60" -> "40fr 60fr".
 * @param {string} split
 */
export function splitColumns(split) {
  return String(split)
    .split("/")
    .map((part) => `${Number(part) || 1}fr`)
    .join(" ");
}

/**
 * The full page.
 * @param {ReturnType<import("./deck.js").loadDeck>} deck
 * @param {{ mode?: "dev" | "static" }} options
 */
export function renderDeckPage(deck, { mode = "dev" } = {}) {
  const fonts = themeFontCss(deck.theme)
    .map((css) => `<link rel="stylesheet" href="vendor/npm/${css}">`)
    .join("\n");
  const client = {
    deck: deck.name,
    title: deck.config.title ?? deck.name,
    dev: mode === "dev",
    totalTime: Number(deck.config.target_time) || null,
    slides: deck.slides.map(({ file, meta }) => ({
      file,
      title: meta.title ?? "",
      layout: meta.layout ?? "content",
      time: Number(meta.time) || null,
    })),
  };
  const values = {
    title: escapeHtml(deck.config.title ?? deck.name),
    fonts,
    themeCss: themeToCss(deck.theme),
    mode: deck.theme.mode === "light" ? "light" : "dark",
    slides: renderSlides(deck, mode).join("\n"),
    config: JSON.stringify(client).replaceAll("<", "\\u003c"),
  };
  return readFileSync(TEMPLATE, "utf8").replace(/\{\{(\w+)\}\}/g, (_, key) => values[key] ?? "");
}
