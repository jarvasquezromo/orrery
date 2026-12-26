import { cpSync, existsSync } from "node:fs";
import path from "node:path";
import { updateConfig } from "../server/deck.js";
import { TEMPLATES_DIR, deckDir } from "../server/paths.js";
import { listThemes } from "../server/theme.js";
import { requireDeck } from "./args.js";

export const summary = "Create a deck from the starter template.";
export const usage = "new <deck> [--theme name] [--title text] [--minutes n]";
export const help = `${summary}

Creates decks/<deck>/ with deck.yaml and four starter slides.
Deck names use letters, digits, - and _. Themes: ${listThemes().join(", ")}.`;

const SECONDS_PER_MINUTE = 60;

export async function run(args) {
  const name = requireDeck(args, usage);
  const dir = deckDir(name);
  if (!dir) {
    throw new Error(`"${name}" is not a valid deck name (letters, digits, - and _).`);
  }
  if (existsSync(dir)) {
    throw new Error(`decks/${name} already exists.`);
  }
  const theme = args.flags.theme ?? "midnight";
  if (!listThemes().includes(theme)) {
    throw new Error(`Unknown theme "${theme}".`);
  }

  cpSync(path.join(TEMPLATES_DIR, "starter"), dir, { recursive: true });
  updateConfig(name, (doc) => {
    doc.set("theme", theme);
    if (args.flags.title) {
      doc.set("title", args.flags.title);
    }
    if (args.flags.minutes) {
      doc.set("target_time", Number(args.flags.minutes) * SECONDS_PER_MINUTE);
    }
  });
  console.log(`Created decks/${name}/ with the "${theme}" theme.`);
  console.log(`Next: npx orrery dev ${name} --open`);
}
