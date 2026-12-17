import { fileURLToPath } from "node:url";
import { loadDeck } from "../server/deck.js";
import { requireDeck } from "./args.js";
import { openDeck, showSlide } from "./browser.js";
import { checkStatic, formatTime } from "./check-static.js";

export const MIN_FONT_PX = 24;
/** Share of the smaller part that may be covered before "overlap" is reported. */
export const MAX_OVERLAP = 0.15;
const INSPECT_SCRIPT = fileURLToPath(new URL("./check-page.js", import.meta.url));

export const summary = "Find problems: missing files, overflow, small text, low contrast, timing.";
export const usage = "check <deck> [--no-browser] [--strict]";
export const help = `${summary}

Without a browser it checks files, settings, data, simulations and timing.
With Chrome (default) it also opens every slide and checks:
  overflow   text that leaves the slide or a slide that is too full
  small text anything under ${MIN_FONT_PX}px on the 1920 x 1080 slide
  contrast   text below WCAG AA against its background
  overlap    a placed part covering another part

Exit code 1 when there are errors (or warnings, with --strict).
Run it after every change; it is the AI's definition of done.`;

async function checkInBrowser(deck, problems) {
  const { page, failures, close } = await openDeck(deck.name);
  await page.addScriptTag({ path: INSPECT_SCRIPT });
  try {
    for (const [i, slide] of deck.slides.entries()) {
      await showSlide(page, i);
      const label = `${i + 1} ${slide.file}`;
      const options = { minFontPx: MIN_FONT_PX, maxOverlap: MAX_OVERLAP };
      const found = await page.evaluate((opts) => window.orreryInspectSlide(opts), options);
      const add = (level, message) => problems.push({ level, slide: label, message });
      if (found.overflow.length) {
        const [first, ...rest] = found.overflow;
        add(
          "error",
          `overflows the slide from "${first}"${rest.length ? ` (+${rest.length} more)` : ""}`,
        );
      }
      for (const item of found.small) {
        add("warning", `text under ${MIN_FONT_PX}px: ${item}`);
      }
      for (const item of found.overlap) {
        add("warning", `overlap: ${item}`);
      }
      for (const item of found.lowContrast) {
        add("warning", `low contrast: ${item}`);
      }
    }
  } finally {
    await close();
  }
  for (const failure of new Set(failures)) {
    problems.push({ level: "error", slide: "page", message: failure });
  }
}

function report(problems, { planned, target }) {
  for (const { level, slide, message } of problems) {
    console.log(`${level === "error" ? "✗" : "!"} [${slide}] ${message}`);
  }
  const errors = problems.filter((p) => p.level === "error").length;
  const warnings = problems.length - errors;
  const time = target
    ? `${formatTime(planned)} planned of ${formatTime(target)}`
    : `${formatTime(planned)} planned`;
  console.log(`\n${errors} error(s), ${warnings} warning(s). Timing: ${time}.`);
  return { errors, warnings };
}

export async function run(args) {
  const deck = loadDeck(requireDeck(args, usage));
  const { problems, planned, target } = checkStatic(deck);
  if (!args.flags["no-browser"]) {
    await checkInBrowser(deck, problems);
  }
  const { errors, warnings } = report(problems, { planned, target });
  return errors || (args.flags.strict && warnings) ? 1 : 0;
}
