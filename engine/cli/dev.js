import { spawn } from "node:child_process";
import { listDecks } from "../server/deck.js";
import { startServer } from "../server/server.js";

export const summary = "Present and edit a deck in the browser, with live reload.";
export const usage = "dev [deck] [--port 4321] [--open]";
export const help = `${summary}

In the browser:
  E      open the editor for the current slide
  T      open the theme picker
  S      speaker view (notes, timer, pace)
  O/Esc  overview of all slides
  G      jump to a slide by number
  ?      all keys`;

const DEFAULT_PORT = 4321;

function openBrowser(url) {
  const opener = { darwin: "open", win32: "start" }[process.platform] ?? "xdg-open";
  spawn(opener, [url], {
    stdio: "ignore",
    detached: true,
    shell: process.platform === "win32",
  }).unref();
}

export async function run({ positional, flags }) {
  const port = Number(flags.port ?? DEFAULT_PORT);
  const deck = positional[0] ?? listDecks()[0];
  const { url } = await startServer({ port });
  const target = deck ? `${url}/deck/${deck}/` : url;
  console.log(`Orrery is running at ${url}`);
  if (deck) {
    console.log(`Deck "${deck}": ${target}   (theme picker: ${target}theme)`);
  }
  console.log("Press E in the deck to edit, Ctrl+C here to stop.");
  if (flags.open) {
    openBrowser(target);
  }
  return new Promise(() => {});
}
