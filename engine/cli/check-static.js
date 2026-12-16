/**
 * Checks that need no browser: files exist, settings are valid, data and
 * simulations are found, and the planned time adds up.
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { unlistedSlides } from "../server/deck.js";
import { SIMS_DIR, resolveAsset } from "../server/paths.js";
import { lintSlide, parseBlocks, blockNames } from "../server/slide.js";

const TIME_TOLERANCE = 0.1;
const SRC_ATTRIBUTE = /<o-chart\b[^>]*\bsrc="([^"]+)"/g;
const SIM_NAME = /<o-sim\b[^>]*\bname="([^"]+)"/g;
const MARKDOWN_IMAGE = /!\[[^\]]*\]\(([^)\s]+)\)/g;
const IS_URL = /^(https?:)?\/\//;
const FENCED_CODE = /```[\s\S]*?```/g;

/**
 * @typedef {{ level: "error" | "warning", slide: string, message: string }} Problem
 */

/** Slide text without code blocks, so examples of syntax are not checked. */
function liveText(slide) {
  return slide.body.replace(FENCED_CODE, "");
}

function referencedFiles(slide) {
  const text = liveText(slide);
  const files = [...text.matchAll(SRC_ATTRIBUTE)].map((m) => ({ file: m[1], kind: "data" }));
  for (const m of text.matchAll(MARKDOWN_IMAGE)) {
    files.push({ file: m[1], kind: "image" });
  }
  if (slide.meta.background) {
    files.push({ file: slide.meta.background, kind: "background" });
  }
  return files.filter(({ file }) => !IS_URL.test(file));
}

function checkAssets(slide, add) {
  for (const { file, kind } of referencedFiles(slide)) {
    const found = resolveAsset(file);
    if (!found) {
      add("error", `${kind} file not found: ${file}`);
    } else if (found.fromExamples) {
      add("warning", `uses example data for ${file} (add your own in data/)`);
    }
  }
  for (const [, name] of liveText(slide).matchAll(SIM_NAME)) {
    if (!existsSync(path.join(SIMS_DIR, `${name}.js`))) {
      add("error", `simulation not found: components/sims/${name}.js`);
    }
  }
}

function checkTiming(deck, problems) {
  const target = Number(deck.config.target_time);
  const main = deck.slides.filter((slide) => !slide.meta.backup);
  const planned = main.reduce((sum, slide) => sum + (Number(slide.meta.time) || 0), 0);
  const untimed = main.filter((slide) => !slide.meta.time).length;
  if (untimed) {
    problems.push({
      level: "warning",
      slide: "deck",
      message: `${untimed} slide(s) have no planned time`,
    });
  }
  if (target && Math.abs(planned - target) > target * TIME_TOLERANCE) {
    const message = `planned ${formatTime(planned)} vs target ${formatTime(target)}`;
    problems.push({ level: "warning", slide: "deck", message });
  }
  return { planned, target };
}

/**
 * 125 -> "2:05".
 * @param {number} seconds
 */
export function formatTime(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/**
 * @param {ReturnType<import("../server/deck.js").loadDeck>} deck
 * @returns {{ problems: Problem[], planned: number, target: number }}
 */
export function checkStatic(deck) {
  const problems = [];
  deck.slides.forEach((slide, i) => {
    const label = `${i + 1} ${slide.file}`;
    const add = (level, message) => problems.push({ level, slide: label, message });
    if (slide.missing) {
      return add("error", "listed in deck.yaml but the file does not exist");
    }
    for (const message of lintSlide(slide.meta, blockNames(parseBlocks(slide.body)))) {
      add(message === "no speaker notes" ? "warning" : "error", message);
    }
    checkAssets(slide, add);
  });
  for (const file of unlistedSlides(deck)) {
    problems.push({
      level: "warning",
      slide: file,
      message: "in slides/ but not listed in deck.yaml",
    });
  }
  return { problems, ...checkTiming(deck, problems) };
}
