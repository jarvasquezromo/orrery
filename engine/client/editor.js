/**
 * The slide editor (dev mode, press E). It edits the slide's text file
 * through the local server: settings at the top, the slide text, and the
 * speaker notes. Every change is saved to disk and shown at once.
 * While it is open, parts of the slide can be moved, resized and edited in
 * place (arrange.js).
 */
import { Arranger } from "./arrange.js";
import { buildPanel, fillLayoutOptions } from "./editor-panel.js";

const SAVE_DELAY_MS = 400;
const STORAGE_KEY = "orrery-editor-open";
const NOTES_BLOCK = /\n*^:::[ \t]*notes[ \t]*\n([\s\S]*?)^:::[ \t]*$\n?/m;
const SETTING_FIELDS = ["title", "layout", "time", "section"];

/**
 * Split the speaker notes out of a slide body.
 * @param {string} body
 */
export function splitNotes(body) {
  const match = body.match(NOTES_BLOCK);
  if (!match) {
    return { main: body.trim(), notes: "" };
  }
  return { main: body.replace(NOTES_BLOCK, "\n").trim(), notes: match[1].trim() };
}

/**
 * Put the notes back as a `::: notes` block at the end.
 * @param {string} main
 * @param {string} notes
 */
export function joinNotes(main, notes) {
  const text = main.trim();
  return notes.trim() ? `\n${text}\n\n::: notes\n${notes.trim()}\n:::\n` : `\n${text}\n`;
}

/** Remember across reloads whether the editor was open. Storage may be off. */
const openState = {
  save(open) {
    try {
      sessionStorage.setItem(STORAGE_KEY, open ? "1" : "");
    } catch {
      // Without storage the editor simply starts closed after a reload.
    }
  },
  load() {
    try {
      return sessionStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  },
};

class SlideEditor {
  constructor(deck, config) {
    this.deck = deck;
    this.config = config;
    this.clientId = crypto.randomUUID();
    this.panel = buildPanel();
    this.fields = Object.fromEntries(
      [...this.panel.querySelectorAll("[data-field]")].map((el) => [el.dataset.field, el]),
    );
    this.isOpen = false;
    this.data = null;
    this.slide = null;
    this.timer = null;
    this.toggle = () => (this.isOpen ? this.close() : this.open());
    this.arranger = new Arranger(this);
  }

  async request(method, path, body) {
    const response = await fetch(`api/deck/${this.config.deck}${path}`, {
      method,
      headers: { "content-type": "application/json", "x-orrery-client": this.clientId },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await response.json();
    if (!response.ok) {
      throw new Error(json.error ?? response.statusText);
    }
    return json;
  }

  setStatus(text) {
    this.panel.querySelector(".o-editor__status").textContent = text;
  }

  index() {
    return this.deck.getIndices().h;
  }

  showSlide() {
    const file = this.deck.getCurrentSlide()?.dataset.file;
    this.slide = this.data.slides.find((slide) => slide.file === file);
    if (!this.slide) {
      return;
    }
    const { meta, body } = this.slide;
    const { main, notes } = splitNotes(body);
    for (const key of SETTING_FIELDS) {
      this.fields[key].value = meta[key] ?? "";
    }
    this.fields.layout.value = meta.layout ?? "content";
    this.fields.body.value = main;
    this.fields.notes.value = notes;
    this.panel.querySelector(".o-editor__where").textContent =
      `Slide ${this.index() + 1} · ${this.slide.file}`;
    this.panel.querySelector(".o-editor__hint").textContent =
      this.data.meta.layouts[this.fields.layout.value]?.summary ?? "";
  }

  collect() {
    const meta = { ...this.slide.meta };
    for (const key of SETTING_FIELDS) {
      const value = this.fields[key].value.trim();
      if (value === "") {
        delete meta[key];
      } else {
        meta[key] = key === "time" ? Number(value) : value;
      }
    }
    return { meta, body: joinNotes(this.fields.body.value, this.fields.notes.value) };
  }

  /** Swap the shown slide for the server's fresh render, without a reload. */
  replaceSection(html) {
    const section = this.deck.getCurrentSlide();
    const fresh = document.createRange().createContextualFragment(html).firstElementChild;
    for (const { name } of [...section.attributes]) {
      section.removeAttribute(name);
    }
    for (const { name, value } of [...fresh.attributes]) {
      section.setAttribute(name, value);
    }
    section.innerHTML = fresh.innerHTML;
    const index = this.index();
    this.deck.sync();
    this.deck.slide(index);
  }

  async save() {
    clearTimeout(this.timer);
    if (!this.slide) {
      return;
    }
    const content = this.collect();
    const path = `/slide/${encodeURIComponent(this.slide.file)}`;
    try {
      const result = await this.request("PUT", path, content);
      // Keep the server's copy: part positions refer to it exactly.
      this.slide.meta = result.meta;
      this.slide.body = result.body;
      this.replaceSection(result.html);
      this.setStatus("Saved");
    } catch (error) {
      this.setStatus(`Not saved: ${error.message}`);
    }
  }

  /** Move, restyle, edit or add a part of the slide (see arrange.js). */
  async partOp(input) {
    if (this.timer) {
      await this.save();
    }
    const path = `/slide/${encodeURIComponent(this.slide.file)}/part`;
    try {
      const result = await this.request("POST", path, input);
      this.slide.meta = result.meta;
      this.slide.body = result.body;
      this.replaceSection(result.html);
      this.showSlide();
      this.setStatus("Saved");
    } catch (error) {
      this.setStatus(`Not saved: ${error.message}`);
    }
  }

  scheduleSave() {
    this.setStatus("Editing…");
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.save(), SAVE_DELAY_MS);
  }

  /** Add, duplicate, delete or move a slide, then reload on the right slide. */
  async changeStructure(action, extra = {}) {
    await this.save();
    const index = this.index();
    await this.request("POST", "/slides", { action, file: this.slide.file, ...extra });
    const target = { add: index + 1, duplicate: index + 1, delete: Math.max(0, index - 1) };
    window.location.hash = `#/${action === "move" ? extra.to : target[action]}`;
    window.location.reload();
  }

  async open() {
    const [data, meta] = await Promise.all([
      this.request("GET", ""),
      fetch("api/meta").then((response) => response.json()),
    ]);
    this.data = { ...data, meta };
    fillLayoutOptions(this.panel, meta.layouts);
    document.body.classList.add("o-editing");
    this.isOpen = true;
    openState.save(true);
    this.deck.layout();
    this.showSlide();
  }

  async close() {
    this.arranger.select(null);
    await this.save();
    document.body.classList.remove("o-editing");
    this.isOpen = false;
    openState.save(false);
    this.deck.layout();
  }

  /** Double-click a part of the slide: edit its text right there. */
  async editInPlace(event) {
    const part = this.arranger.partAt(event.target);
    if (!part) {
      return;
    }
    if (!this.isOpen) {
      await this.open();
    }
    this.arranger.editText(this.arranger.partAt(event.target) ?? part);
  }

  onKey(event) {
    event.stopPropagation();
    if (event.key === "Escape") {
      this.close();
    }
    if (event.key === "s" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      this.save();
    }
  }

  onClick(event) {
    const actions = {
      close: () => this.close(),
      add: () =>
        this.changeStructure("add", {
          layout: this.fields.newLayout.value,
          after: this.slide.file,
        }),
      box: () => this.arranger.run({ op: "add" }),
      duplicate: () => this.changeStructure("duplicate"),
      delete: () => this.changeStructure("delete"),
      up: () => this.index() > 0 && this.changeStructure("move", { to: this.index() - 1 }),
      down: () => this.changeStructure("move", { to: this.index() + 1 }),
    };
    actions[event.target.dataset.action]?.();
  }

  listen() {
    this.panel.addEventListener("input", () => this.scheduleSave());
    this.panel.addEventListener("keydown", (event) => this.onKey(event));
    this.panel.addEventListener("click", (event) => this.onClick(event));
    this.deck.on("slidechanged", async () => {
      if (this.isOpen) {
        await this.save();
        this.showSlide();
      }
    });
    document
      .querySelector(".reveal .slides")
      .addEventListener("dblclick", (event) => this.editInPlace(event));
    this.arranger.listen();
    if (openState.load()) {
      this.open();
    }
  }
}

/**
 * @param {object} deck the reveal.js deck
 * @param {{ deck: string }} config window.ORRERY
 * @returns {{ toggle: () => void, clientId: string }}
 */
export function startEditor(deck, config) {
  const editor = new SlideEditor(deck, config);
  editor.listen();
  return editor;
}
