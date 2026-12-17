/**
 * Checks that run inside the browser on the shown slide: content that
 * overflows the slide, text that is too small, text with too little
 * contrast, and placed parts that cover other parts.
 *
 * This file is injected into the page as a classic script (see check.js),
 * so it has no imports or exports; it publishes `window.orreryInspectSlide`.
 */

const SKIP = ".o-footer, .notes, .katex, .o-sim__panel, o-chart, .o-region--media";
const LARGE_TEXT_PX = 36;
const LARGE_BOLD_TEXT_PX = 29;
const BOLD = 700;
const MIN_CONTRAST = 4.5;
const MIN_CONTRAST_LARGE = 3;
const TOLERANCE_PX = 2;

function describe(el) {
  return (el.textContent || el.tagName).trim().replace(/\s+/g, " ").slice(0, 50);
}

function parseRgb(color) {
  return (color.match(/[\d.]+/g) ?? []).map(Number);
}

function luminance([r, g, b]) {
  const [lr, lg, lb] = [r, g, b].map((value) => {
    const s = value / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

function contrastRatio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The first solid background behind an element. */
function backgroundOf(el) {
  for (let node = el; node; node = node.parentElement) {
    const rgba = parseRgb(getComputedStyle(node).backgroundColor);
    if (rgba.length === 3 || (rgba.length === 4 && rgba[3] > 0.5)) {
      return rgba;
    }
  }
  return parseRgb(getComputedStyle(document.querySelector(".reveal")).backgroundColor);
}

function hasOwnText(el) {
  return [...el.childNodes].some(
    (node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim(),
  );
}

function checkText(el, box, minFontPx, result) {
  const rect = el.getBoundingClientRect();
  if (rect.width === 0) {
    return;
  }
  if (rect.right > box.right + TOLERANCE_PX || rect.bottom > box.bottom + TOLERANCE_PX) {
    result.overflow.push(describe(el));
  }
  const style = getComputedStyle(el);
  const size = parseFloat(style.fontSize);
  if (size < minFontPx) {
    result.small.push(`${Math.round(size)}px "${describe(el)}"`);
  }
  const bold = Number(style.fontWeight) >= BOLD;
  const large = size >= LARGE_TEXT_PX || (size >= LARGE_BOLD_TEXT_PX && bold);
  const ratio = contrastRatio(parseRgb(style.color), backgroundOf(el));
  if (ratio < (large ? MIN_CONTRAST_LARGE : MIN_CONTRAST)) {
    result.lowContrast.push(`${ratio.toFixed(1)}:1 "${describe(el)}"`);
  }
}

function coveredShare(a, b) {
  const width = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
  const height = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const smaller = Math.min(a.width * a.height, b.width * b.height);
  return smaller > 0 ? (width * height) / smaller : 0;
}

function checkOverlap(slide, maxOverlap, result) {
  const parts = [...slide.querySelectorAll("[data-o-src]")].filter(
    (el) => el.getBoundingClientRect().width > 0,
  );
  for (const placed of slide.querySelectorAll(".o-placed")) {
    for (const other of parts) {
      const related = other === placed || other.contains(placed) || placed.contains(other);
      const share = related
        ? 0
        : coveredShare(placed.getBoundingClientRect(), other.getBoundingClientRect());
      if (share > maxOverlap) {
        result.overlap.push(`"${describe(placed)}" covers "${describe(other)}"`);
      }
    }
  }
}

/**
 * Inspect the present slide.
 * @param {{ minFontPx: number, maxOverlap: number }} options
 * @returns {{ overflow: string[], small: string[], lowContrast: string[], overlap: string[] }}
 */
function inspectSlide({ minFontPx, maxOverlap }) {
  const slide = document.querySelector(".reveal .slides > section.present");
  const box = slide.getBoundingClientRect();
  const result = { overflow: [], small: [], lowContrast: [], overlap: [] };
  const textElements = [...slide.querySelectorAll(".o-frame *")].filter(
    (el) => !el.closest(SKIP) && hasOwnText(el),
  );
  for (const el of textElements) {
    checkText(el, box, minFontPx, result);
  }
  checkOverlap(slide, maxOverlap, result);
  const frame = slide.querySelector(".o-frame");
  if (frame && frame.scrollHeight > frame.clientHeight + TOLERANCE_PX * 2) {
    result.overflow.push(`content is ${frame.scrollHeight - frame.clientHeight}px too tall`);
  }
  return result;
}

window.orreryInspectSlide = inspectSlide;
