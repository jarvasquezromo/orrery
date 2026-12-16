/**
 * Checks run inside the browser on the shown slide: content that overflows
 * the slide, text that is too small, and text with too little contrast.
 * `inspectSlide` is serialized and run in the page, so it must not use
 * anything from outside its own body except its argument.
 */

export const MIN_FONT_PX = 24;

/**
 * Runs in the page. Inspects the present slide.
 * @param {{ minFontPx: number }} options
 * @returns {{ overflow: string[], small: string[], lowContrast: string[] }}
 */
export function inspectSlide({ minFontPx }) {
  const slide = document.querySelector(".reveal .slides > section.present");
  const box = slide.getBoundingClientRect();
  const skip = (el) =>
    el.closest(".o-footer, .notes, .katex, .o-sim__panel, o-chart, .o-region--media");
  const describe = (el) => (el.textContent || el.tagName).trim().replace(/\s+/g, " ").slice(0, 50);

  const parse = (color) => (color.match(/[\d.]+/g) ?? []).map(Number);
  const luminance = ([r, g, b]) => {
    const c = [r, g, b].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const background = (el) => {
    for (let node = el; node; node = node.parentElement) {
      const rgba = parse(getComputedStyle(node).backgroundColor);
      if (rgba.length === 3 || (rgba.length === 4 && rgba[3] > 0.5)) {
        return rgba;
      }
    }
    return parse(getComputedStyle(document.querySelector(".reveal")).backgroundColor);
  };
  const ratio = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };

  const result = { overflow: [], small: [], lowContrast: [] };
  const textElements = [...slide.querySelectorAll(".o-frame *")].filter(
    (el) => !skip(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()),
  );
  for (const el of textElements) {
    const rect = el.getBoundingClientRect();
    if (rect.width === 0) {
      continue;
    }
    const tolerance = 2;
    if (rect.right > box.right + tolerance || rect.bottom > box.bottom + tolerance) {
      result.overflow.push(describe(el));
    }
    const style = getComputedStyle(el);
    const size = parseFloat(style.fontSize);
    if (size < minFontPx) {
      result.small.push(`${Math.round(size)}px "${describe(el)}"`);
    }
    const contrast = ratio(parse(style.color), background(el));
    const large = size >= 36 || (size >= 29 && Number(style.fontWeight) >= 700);
    if (contrast < (large ? 3 : 4.5)) {
      result.lowContrast.push(`${contrast.toFixed(1)}:1 "${describe(el)}"`);
    }
  }
  const frame = slide.querySelector(".o-frame");
  if (frame && frame.scrollHeight > frame.clientHeight + 4) {
    result.overflow.push(`content is ${frame.scrollHeight - frame.clientHeight}px too tall`);
  }
  return result;
}
