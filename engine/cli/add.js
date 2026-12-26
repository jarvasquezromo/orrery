import { LAYOUT_NAMES } from "../shared/layouts.js";
import { addSlide } from "../server/edit.js";
import { loadDeck } from "../server/deck.js";
import { requireDeck } from "./args.js";

export const summary = "Add a slide from a layout's starter file.";
export const usage = "add <deck> <layout> [--title text] [--after n|file]";
export const help = `${summary}

Layouts: ${LAYOUT_NAMES.join(", ")} (see \`orrery layouts\`).
--after takes a slide number (as in the footer) or a file name; default: the end.`;

/**
 * Turn "--after 3" or "--after intro.md" into a file name.
 * @param {ReturnType<typeof loadDeck>} deck
 * @param {string | true | undefined} after
 */
export function resolveAfter(deck, after) {
  if (after === undefined || after === true) {
    return undefined;
  }
  const number = Number(after);
  const slide = Number.isInteger(number)
    ? deck.slides[number - 1]
    : deck.slides.find((s) => s.file === after);
  if (!slide) {
    throw new Error(`No slide "${after}" in deck "${deck.name}".`);
  }
  return slide.file;
}

export async function run(args) {
  const name = requireDeck(args, usage);
  const layout = args.positional[1];
  if (!layout) {
    throw new Error(`Missing layout. Usage: orrery ${usage}`);
  }
  const after = resolveAfter(loadDeck(name), args.flags.after);
  const title = typeof args.flags.title === "string" ? args.flags.title : undefined;
  const file = addSlide(name, { layout, title, after });
  console.log(`Added decks/${name}/slides/${file}`);
}
