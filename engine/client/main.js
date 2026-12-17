/**
 * Page entry: start reveal.js with Orrery's settings, register the
 * components, and in dev mode add the editor, the theme hooks and live reload.
 */
import Reveal from "../../vendor/reveal/reveal.mjs";
import Highlight from "../../vendor/reveal/plugin/highlight.mjs";
import Notes from "../../vendor/reveal/plugin/notes.mjs";
import "./components/o-chart.js";
import "./components/o-sim.js";

const SLIDE_WIDTH = 1920;
const SLIDE_HEIGHT = 1080;
const DEFAULT_SECONDS_PER_SLIDE = 60;
const KEY_E = 69;
const KEY_T = 84;

const config = window.ORRERY;

function revealOptions() {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return {
    width: SLIDE_WIDTH,
    height: SLIDE_HEIGHT,
    margin: 0,
    minScale: 0.05,
    maxScale: 4,
    center: false,
    display: "flex",
    hash: true,
    controls: false,
    progress: true,
    slideNumber: false,
    transition: reduceMotion ? "none" : "fade",
    transitionSpeed: "fast",
    backgroundTransition: reduceMotion ? "none" : "fade",
    pdfSeparateFragments: false,
    totalTime: config.totalTime ?? undefined,
    defaultTiming: config.totalTime ? undefined : DEFAULT_SECONDS_PER_SLIDE,
    plugins: [Notes, Highlight],
  };
}

async function startDevTools(deck) {
  const [{ startEditor }, { startLiveReload }, { listenForThemePreview }] = await Promise.all([
    import("./editor.js"),
    import("./live-reload.js"),
    import("./theme-preview.js"),
  ]);
  const editor = startEditor(deck, config);
  startLiveReload(editor.clientId);
  listenForThemePreview();
  deck.addKeyBinding({ keyCode: KEY_E, key: "E", description: "Edit this slide" }, editor.toggle);
  deck.addKeyBinding({ keyCode: KEY_T, key: "T", description: "Theme picker" }, () =>
    window.open(`/deck/${config.deck}/theme`, "orrery-theme"),
  );
}

async function start() {
  const deck = new Reveal(document.querySelector(".reveal"), revealOptions());
  await deck.initialize();
  // Tools (check, shot, pdf) drive the deck through this handle.
  window.Reveal = deck;
  const inPreview = window.self !== window.top;
  if (config.dev && !inPreview) {
    await startDevTools(deck);
  }
  if (config.dev && inPreview) {
    (await import("./theme-preview.js")).listenForThemePreview();
  }
  document.documentElement.dataset.ready = "true";
}

start();
