/**
 * Theme picker: choose a preset, adjust colors, fonts and shape, see the
 * deck change live, and save only the differences to deck.yaml.
 */
import { themeContrastReport } from "../shared/color.js";
import { themeFontCss, themeToCss } from "../shared/theme-css.js";

const COLOR_FIELDS = {
  background: "Background",
  surface: "Panels",
  text: "Text",
  muted: "Secondary text",
  accent: "Accent",
  accent_2: "Second accent",
  line: "Lines",
};

const deckName = window.location.pathname.split("/")[2];
const $ = (selector) => document.querySelector(selector);
const iframe = $("iframe");
let presets = [];
let theme = null;

function swatches(colors) {
  return ["background", "text", "accent", "accent_2", "muted"]
    .map((key) => `<i style="background:${colors[key]}"></i>`)
    .join("");
}

function renderPresets() {
  $(".o-picker__presets").innerHTML = presets
    .map(
      (
        preset,
      ) => `<button class="o-picker__preset" data-preset="${preset.id}" title="${preset.description}">
        <span class="o-picker__swatches">${swatches(preset.colors)}</span>${preset.name}</button>`,
    )
    .join("");
}

function renderColorFields() {
  $(".o-picker__colors").innerHTML = Object.entries(COLOR_FIELDS)
    .map(
      ([key, label]) => `<label class="o-picker__row">${label}
        <span class="o-picker__color"><input type="color" data-color="${key}"><input data-hex="${key}" size="8"></span></label>`,
    )
    .join("");
}

function fillFontSelects(fonts) {
  for (const select of document.querySelectorAll("[data-font]")) {
    for (const name of Object.keys(fonts)) {
      select.add(new Option(name, name));
    }
  }
}

/** Put the current theme's values into the controls. */
function showValues() {
  for (const key of Object.keys(COLOR_FIELDS)) {
    $(`[data-color="${key}"]`).value = theme.colors[key];
    $(`[data-hex="${key}"]`).value = theme.colors[key];
  }
  for (const select of document.querySelectorAll("[data-font]")) {
    select.value = theme.fonts[select.dataset.font];
  }
  $('[data-shape="mode"]').value = theme.mode;
  for (const key of ["radius", "heading_weight", "heading_case"]) {
    $(`[data-shape="${key}"]`).value = theme.shape[key];
  }
  for (const button of document.querySelectorAll("[data-preset]")) {
    button.classList.toggle("is-active", button.dataset.preset === theme.id);
  }
}

function showContrast() {
  $(".o-picker__contrast").innerHTML = themeContrastReport(theme.colors)
    .map(
      ({ pair, ratio, min, ok }) =>
        `<li class="${ok ? "is-ok" : "is-low"}">${ok ? "✓" : "⚠"} ${pair}: ${ratio}:1 <small>(needs ${min})</small></li>`,
    )
    .join("");
}

function preview() {
  const fonts = themeFontCss(theme).map((css) => `vendor/npm/${css}`);
  iframe.contentWindow?.postMessage(
    { type: "orrery-theme", css: themeToCss(theme), fonts, mode: theme.mode },
    window.location.origin,
  );
  showContrast();
  $(".o-picker__status").textContent = "Not saved";
}

function setColor(key, value) {
  const preset = presets.find((p) => p.id === theme.id);
  // Keep the first chart color tied to the accent when the preset ties them.
  if (key === "accent" && preset.colors.series?.[0] === preset.colors.accent) {
    theme.colors.series = [value, ...theme.colors.series.slice(1)];
  }
  theme.colors[key] = value;
}

function onInput(event) {
  const { color, hex, font, shape } = event.target.dataset;
  const value = event.target.value;
  if (color || (hex && /^#[0-9a-f]{6}$/i.test(value))) {
    setColor(color ?? hex, value);
  }
  if (font) {
    theme.fonts[font] = value;
  }
  if (shape === "mode") {
    theme.mode = value;
  } else if (shape === "heading_case") {
    theme.shape.heading_case = value;
  } else if (shape) {
    theme.shape[shape] = Number(value);
  }
  // Leave a hex field alone while someone is typing in it.
  if (!hex) {
    showValues();
  } else if (/^#[0-9a-f]{6}$/i.test(value)) {
    $(`[data-color="${hex}"]`).value = value;
  }
  preview();
}

function choosePreset(id) {
  theme = structuredClone(presets.find((preset) => preset.id === id));
  showValues();
  preview();
}

async function save() {
  const { id: name, colors, fonts, shape, mode } = theme;
  const response = await fetch(`api/deck/${deckName}/theme`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name, colors, fonts, shape, mode }),
  });
  $(".o-picker__status").textContent = response.ok ? "Saved to deck.yaml" : "Could not save";
}

async function start() {
  const [deck, list, meta] = await Promise.all(
    [`api/deck/${deckName}`, "api/themes", "api/meta"].map((url) =>
      fetch(url).then((r) => r.json()),
    ),
  );
  presets = list;
  theme = structuredClone(deck.theme);
  renderPresets();
  renderColorFields();
  fillFontSelects(meta.fonts);
  showValues();
  showContrast();
  $(".o-picker__deck").href = `deck/${deckName}/`;
  iframe.src = `deck/${deckName}/`;
  iframe.addEventListener("load", preview);
  document.querySelector(".o-picker").addEventListener("input", onInput);
  $(".o-picker__presets").addEventListener("click", (event) => {
    const id = event.target.closest("[data-preset]")?.dataset.preset;
    if (id) {
      choosePreset(id);
    }
  });
  $(".o-picker__save").addEventListener("click", save);
  $(".o-picker__nav").addEventListener("click", (event) => {
    const step = Number(event.target.dataset.step);
    if (step) {
      iframe.contentWindow.Reveal?.[step > 0 ? "next" : "prev"]();
    }
  });
}

start();
