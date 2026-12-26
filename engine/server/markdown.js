/**
 * Markdown with math. `$x$` and `$$x$$` are rendered by KaTeX on the server,
 * so slides need no math script in the page. Code is protected first, so a
 * dollar sign inside code stays a dollar sign.
 */
import katex from "katex";
import { Marked } from "marked";

const marked = new Marked({ gfm: true, breaks: false });

const FENCED_CODE = /```[\s\S]*?```/g;
const INLINE_CODE = /`[^`\n]+`/g;
const DISPLAY_MATH = /\$\$([\s\S]+?)\$\$/g;
// Inline math must not start or end with a space, so "$5 and $6" stays text.
const INLINE_MATH = /(?<![\\$])\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/g;

/**
 * Replace every match with a token and remember the original.
 * @param {string} text
 * @param {RegExp} pattern
 * @param {string[]} store
 * @param {(match: string, inner: string) => string} transform
 */
function stash(text, pattern, store, transform) {
  return text.replace(pattern, (match, inner) => {
    store.push(transform(match, inner));
    return `OSTASH${store.length - 1}X`;
  });
}

function restore(text, store) {
  return text.replace(/OSTASH(\d+)X/g, (_, i) => store[Number(i)]);
}

function renderMath(source, displayMode) {
  return katex.renderToString(source.trim(), { displayMode, throwOnError: false });
}

// A paragraph holding only a chart, a simulation, an image or a video.
const MEDIA_PARAGRAPH =
  /<p>\s*(<(o-[a-z-]+)\b[\s\S]*?<\/\2>|<img\b[^>]*>|<video\b[\s\S]*?<\/video>)\s*<\/p>/g;

/**
 * Remove the paragraph around stand-alone media, so it can fill its region.
 * @param {string} html
 */
function unwrapMedia(html) {
  return html.replace(MEDIA_PARAGRAPH, "$1");
}

/**
 * The top-level pieces of a markdown text (heading, paragraph, list, …) with
 * where each starts in the text. Blank space between them is skipped.
 * @param {string} source
 * @returns {{ start: number, raw: string }[]}
 */
export function markdownPieces(source) {
  const pieces = [];
  let position = 0;
  for (const token of marked.lexer(source)) {
    const start = source.indexOf(token.raw, position);
    position = start + token.raw.length;
    if (token.type !== "space" && token.raw.trim()) {
      pieces.push({ start, raw: token.raw.replace(/\s+$/, "") });
    }
  }
  return pieces;
}

/**
 * Add attributes to the first element of an HTML fragment.
 * @param {string} html
 * @param {string} attributes e.g. 'data-o-src="12"'
 */
export function tagFirstElement(html, attributes) {
  return html.replace(/^(\s*<[a-z][\w-]*)/i, `$1 ${attributes}`);
}

/**
 * Render markdown (with math) to HTML.
 * @param {string} source
 * @returns {string}
 */
export function renderMarkdown(source) {
  const code = [];
  const math = [];
  let text = stash(source, FENCED_CODE, code, (m) => m);
  text = stash(text, INLINE_CODE, code, (m) => m);
  text = text.replace(DISPLAY_MATH, (_, inner) => {
    math.push(renderMath(inner, true));
    return `\n\nOMATH${math.length - 1}X\n\n`;
  });
  text = text.replace(INLINE_MATH, (_, inner) => {
    math.push(renderMath(inner, false));
    return `OMATH${math.length - 1}X`;
  });
  const html = unwrapMedia(marked.parse(restore(text, code)));
  return html
    .replace(/<p>OMATH(\d+)X<\/p>/g, (_, i) => `<div class="o-math">${math[Number(i)]}</div>`)
    .replace(/OMATH(\d+)X/g, (_, i) => math[Number(i)]);
}
