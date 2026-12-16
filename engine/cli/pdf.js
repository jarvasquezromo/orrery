import path from "node:path";
import { OUTPUT_DIR } from "../server/paths.js";
import { requireDeck } from "./args.js";
import { VIEWPORT, openDeck } from "./browser.js";

export const summary = "Export a PDF: one page per slide, every step shown.";
export const usage = "pdf <deck> [--out file.pdf] [--notes]";
export const help = `${summary}

Simulations appear as their first frame; videos as their poster.
--notes prints the speaker notes under each slide (a handout for you).`;

const PRINT_SETTLE_MS = 1500;

export async function run(args) {
  const deck = requireDeck(args, usage);
  const out = path.resolve(args.flags.out ?? path.join(OUTPUT_DIR, `${deck}.pdf`));
  const query = args.flags.notes ? "?print-pdf&showNotes=separate-page" : "?print-pdf";
  const { page, close } = await openDeck(deck, { query });
  try {
    await page.addStyleTag({ content: ".o-logo--placeholder { display: none; }" });
    await page.waitForTimeout(PRINT_SETTLE_MS);
    await page.pdf({
      path: out,
      width: `${VIEWPORT.width}px`,
      height: `${VIEWPORT.height}px`,
      printBackground: true,
      preferCSSPageSize: true,
    });
    console.log(out);
  } finally {
    await close();
  }
}
