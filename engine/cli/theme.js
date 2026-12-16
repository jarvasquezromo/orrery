import { contrast } from "../shared/color.js";
import { setTheme } from "../server/edit.js";
import { loadDeck } from "../server/deck.js";
import { listThemes, loadPreset } from "../server/theme.js";

export const summary = "List themes, or set a deck's theme and colors.";
export const usage = "theme list | theme set <deck> <name> [--accent #hex] ...";
export const help = `${summary}

  orrery theme list
  orrery theme set my-talk paper
  orrery theme set my-talk midnight --accent "#2ec4b6" --heading-font Fraunces

Color flags: --background --surface --text --muted --accent --accent-2 --line
Font flags:  --heading-font --body-font --mono-font
Or press T in the deck for the picker with a live preview.`;

const COLOR_FLAGS = ["background", "surface", "text", "muted", "accent", "accent-2", "line"];
const FONT_FLAGS = { "heading-font": "heading", "body-font": "body", "mono-font": "mono" };

function list() {
  for (const id of listThemes()) {
    const { name, description, mode, colors } = loadPreset(id);
    const ratio = contrast(colors.text, colors.background)?.toFixed(1);
    console.log(
      `  ${id.padEnd(10)} ${mode.padEnd(5)} ${description} (text contrast ${ratio}:1) [${name}]`,
    );
  }
}

function set(deckName, presetName, flags) {
  const current = loadDeck(deckName).theme;
  const keepOverrides = current.id === presetName;
  const colors = keepOverrides ? { ...current.colors } : {};
  const fonts = keepOverrides ? { ...current.fonts } : {};
  for (const flag of COLOR_FLAGS) {
    if (typeof flags[flag] === "string") {
      colors[flag.replace("-", "_")] = flags[flag];
    }
  }
  for (const [flag, key] of Object.entries(FONT_FLAGS)) {
    if (typeof flags[flag] === "string") {
      fonts[key] = flags[flag];
    }
  }
  setTheme(deckName, {
    name: presetName,
    colors,
    fonts,
    shape: keepOverrides ? current.shape : {},
  });
  console.log(
    `Deck "${deckName}" now uses "${presetName}". Run \`orrery check ${deckName}\` for contrast.`,
  );
}

export async function run({ positional, flags }) {
  const [action, deck, preset] = positional;
  if (action === "list" || !action) {
    return list();
  }
  if (action === "set" && deck && preset) {
    return set(deck, preset, flags);
  }
  throw new Error(`Usage: orrery ${usage}`);
}
