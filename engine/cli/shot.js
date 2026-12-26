import { mkdirSync } from "node:fs";
import path from "node:path";
import { OUTPUT_DIR } from "../server/paths.js";
import { requireDeck } from "./args.js";
import { openDeck, showSlide, slideCount } from "./browser.js";

export const summary =
  "Save a PNG of one slide (or all), every step shown. For the AI to see its work.";
export const usage = "shot <deck> [slide|all] [--out dir]";
export const help = `${summary}

Slides are numbered from 1, as in the footer. Pictures go to .orrery/shots/<deck>/
unless --out is given. The logo placeholder is hidden, as in a shared build.`;

/**
 * Which slides to capture: "all", a number, or a range like "3-5".
 * @param {string | undefined} spec
 * @param {number} total
 * @returns {number[]} 1-based slide numbers
 */
export function parseSlideSpec(spec, total) {
  const all = Array.from({ length: total }, (_, i) => i + 1);
  if (!spec || spec === "all") {
    return all;
  }
  const [from, to = from] = String(spec).split("-").map(Number);
  if (!(from >= 1 && to <= total && from <= to)) {
    throw new Error(`Slide "${spec}" is out of range: the deck has ${total} slides.`);
  }
  return all.slice(from - 1, to);
}

export async function run(args) {
  const deck = requireDeck(args, usage);
  const out = path.resolve(args.flags.out ?? path.join(OUTPUT_DIR, "shots", deck));
  mkdirSync(out, { recursive: true });
  const { page, close } = await openDeck(deck);
  try {
    await page.addStyleTag({ content: ".o-logo--placeholder { display: none; }" });
    for (const number of parseSlideSpec(args.positional[1], await slideCount(page))) {
      await showSlide(page, number - 1);
      const file = path.join(out, `slide-${String(number).padStart(2, "0")}.png`);
      await page.screenshot({ path: file });
      console.log(file);
    }
  } finally {
    await close();
  }
}
