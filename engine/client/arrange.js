/**
 * Arrange parts on the slide while the editor is open: click a part to
 * select it, drag to move, pull the corner to resize, arrows to nudge,
 * double-click to edit its text. Every change is one request to the server,
 * which rewrites only that part of the slide file (see engine/server/parts.js).
 */
const MIN_DRAG_PX = 4;
const NUDGE = 0.5;
const BIG_NUDGE = 5;
const MEDIA = "o-chart, o-sim, img, video, svg, pre, table";
const CONTROLS = "input, button, select, textarea, a";
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

const TOOLBAR_HTML = `
  <button data-tool="text" title="Edit text (double-click)">Edit text</button>
  <select data-tool="style" title="Box style">
    <option value="plain">plain</option><option value="card">card</option><option value="accent">accent</option>
  </select>
  <button data-tool="reset" title="Put it back into the layout">Back to layout</button>
  <button data-tool="delete" title="Delete this box (Delete key)">Delete</button>`;

/**
 * The text an author edits for a part: a markdown piece as written, or the
 * inside of a block (without its ::: lines).
 * @param {string} body the slide body
 * @param {HTMLElement} el a part with data-o-src / data-o-len
 */
export function partText(body, el) {
  const offset = Number(el.dataset.oSrc);
  const raw = body.slice(offset, offset + Number(el.dataset.oLen));
  if (!el.dataset.oBlock) {
    return raw;
  }
  return raw.replace(/\n$/, "").split("\n").slice(1, -1).join("\n");
}

const isBox = (el) => el?.dataset.oBlock === "box";
const isTyping = () => document.activeElement?.matches("input, textarea, select");

export class Arranger {
  /** @param {{ deck: object, isOpen: boolean, slide: object, partOp: Function }} editor */
  constructor(editor) {
    this.editor = editor;
    this.selected = null;
    this.drag = null;
    this.toolbar = document.createElement("div");
    this.toolbar.className = "o-parttools";
    this.toolbar.hidden = true;
    this.toolbar.innerHTML = TOOLBAR_HTML;
    document.body.append(this.toolbar);
  }

  get section() {
    return this.editor.deck.getCurrentSlide();
  }

  /** The part under an event target on the current slide, if any. */
  partAt(target) {
    const el = target.closest?.("[data-o-src]");
    return el && this.section?.contains(el) ? el : null;
  }

  /** A part's box in percent of the slide. */
  rectOf(el) {
    const slide = this.section.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return {
      x: ((box.left - slide.left) / slide.width) * 100,
      y: ((box.top - slide.top) / slide.height) * 100,
      w: (box.width / slide.width) * 100,
      h: (box.height / slide.height) * 100,
    };
  }

  select(el) {
    this.section
      ?.querySelectorAll(".o-selected")
      .forEach((old) => old.classList.remove("o-selected"));
    this.section?.querySelectorAll(".o-handle").forEach((handle) => handle.remove());
    this.selected = el;
    if (!el) {
      this.toolbar.hidden = true;
      return;
    }
    el.classList.add("o-selected");
    const handle = document.createElement("div");
    handle.className = "o-handle";
    el.append(handle);
    this.showToolbar();
  }

  /** Select the part that now starts at `offset` (after the slide re-rendered). */
  reselect(offset) {
    this.select(this.section.querySelector(`[data-o-src="${offset}"]`));
  }

  showToolbar() {
    const el = this.selected;
    const box = el.getBoundingClientRect();
    this.toolbar.querySelector('[data-tool="style"]').hidden = !isBox(el);
    this.toolbar.querySelector('[data-tool="style"]').value =
      el.className.match(/o-box--(\w+)/)?.[1] ?? "plain";
    this.toolbar.querySelector('[data-tool="delete"]').hidden = !isBox(el);
    this.toolbar.querySelector('[data-tool="reset"]').hidden = !el.classList.contains("o-placed");
    this.toolbar.hidden = false;
    const top = box.top - this.toolbar.offsetHeight - 12;
    this.toolbar.style.top = `${Math.max(4, top)}px`;
    this.toolbar.style.left = `${Math.max(4, box.left)}px`;
  }

  async run(input) {
    const offset = input.offset;
    await this.editor.partOp(input);
    if (input.op === "delete") {
      this.select(null);
    } else if (input.op === "add") {
      this.select([...this.section.querySelectorAll('[data-o-block="box"]')].at(-1) ?? null);
    } else {
      this.reselect(offset);
    }
  }

  /** Show a part at `rect` (percent) while it is being dragged. */
  preview(el, rect, keepHeight) {
    el.classList.add("o-placed");
    el.style.setProperty("--o-x", `${rect.x}%`);
    el.style.setProperty("--o-y", `${rect.y}%`);
    el.style.setProperty("--o-w", `${rect.w}%`);
    el.style.setProperty("--o-h", keepHeight ? `${rect.h}%` : "auto");
  }

  onPointerDown(event) {
    if (!this.editor.isOpen || event.button !== 0 || !this.section?.contains(event.target)) {
      return;
    }
    const resizing = event.target.classList.contains("o-handle");
    const el = resizing ? this.selected : this.partAt(event.target);
    if (!el) {
      this.select(null);
      return;
    }
    if (!resizing && event.target.closest(CONTROLS)) {
      return;
    }
    if (el !== this.selected) {
      this.select(el);
    }
    this.startDrag(el, resizing, event);
    event.preventDefault();
  }

  startDrag(el, resizing, event) {
    const hasMedia = Boolean(el.matches(MEDIA) || el.querySelector(MEDIA));
    const keepHeight = resizing || hasMedia || el.style.getPropertyValue("--o-h") !== "";
    const start = this.rectOf(el);
    this.drag = {
      el,
      resizing,
      keepHeight,
      x: event.clientX,
      y: event.clientY,
      start,
      moved: false,
    };
  }

  onPointerMove(event) {
    const drag = this.drag;
    if (!drag) {
      return;
    }
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < MIN_DRAG_PX) {
      return;
    }
    drag.moved = true;
    document.body.classList.add("o-arranging");
    const slide = this.section.getBoundingClientRect();
    const px = (dx / slide.width) * 100;
    const py = (dy / slide.height) * 100;
    const { x, y, w, h } = drag.start;
    drag.rect = drag.resizing ? { x, y, w: w + px, h: h + py } : { x: x + px, y: y + py, w, h };
    this.preview(drag.el, drag.rect, drag.keepHeight);
    this.showToolbar();
  }

  onPointerUp() {
    const drag = this.drag;
    this.drag = null;
    document.body.classList.remove("o-arranging");
    if (!drag?.moved) {
      return;
    }
    const rect = { ...drag.rect };
    if (!drag.keepHeight) {
      delete rect.h;
    }
    this.run({ op: "place", offset: Number(drag.el.dataset.oSrc), rect });
  }

  /** Arrows nudge the selected part, Delete removes a box, Escape lets go. */
  onKeyDown(event) {
    if (!this.editor.isOpen || !this.selected || isTyping()) {
      return;
    }
    const el = this.selected;
    const offset = Number(el.dataset.oSrc);
    const arrow = ARROWS[event.key];
    if (arrow) {
      const step = event.shiftKey ? BIG_NUDGE : NUDGE;
      const rect = this.rectOf(el);
      const keepHeight = el.style.getPropertyValue("--o-h") !== "";
      const next = { x: rect.x + arrow[0] * step, y: rect.y + arrow[1] * step, w: rect.w };
      this.run({ op: "place", offset, rect: keepHeight ? { ...next, h: rect.h } : next });
    } else if ((event.key === "Delete" || event.key === "Backspace") && isBox(el)) {
      this.run({ op: "delete", offset });
    } else if (event.key === "Escape") {
      this.select(null);
    } else {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  /** Edit a part's text in a box over the slide. Ctrl/Cmd+Enter saves. */
  editText(el) {
    this.select(el);
    const offset = Number(el.dataset.oSrc);
    const original = partText(this.editor.slide.body, el);
    const box = el.getBoundingClientRect();
    const input = document.createElement("textarea");
    input.className = "o-inline-edit";
    input.value = original;
    Object.assign(input.style, {
      left: `${box.left}px`,
      top: `${box.top}px`,
      width: `${Math.max(box.width, 280)}px`,
      height: `${Math.max(box.height, 90)}px`,
    });
    let done = false;
    const finish = (save) => {
      if (done) {
        return;
      }
      done = true;
      input.remove();
      if (save && input.value !== original) {
        this.run({ op: "text", offset, text: input.value });
      }
    };
    input.addEventListener("blur", () => finish(true));
    input.addEventListener("keydown", (event) => {
      event.stopPropagation();
      if (event.key === "Escape") {
        finish(false);
      } else if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
        finish(true);
      }
    });
    document.body.append(input);
    input.focus();
  }

  onToolbar(event) {
    const tool = event.target.dataset.tool;
    const el = this.selected;
    if (!el || !tool || (tool === "style" && event.type === "click")) {
      return;
    }
    const offset = Number(el.dataset.oSrc);
    const actions = {
      text: () => this.editText(el),
      style: () => this.run({ op: "style", offset, style: event.target.value }),
      reset: () => this.run({ op: "reset", offset }),
      delete: () => this.run({ op: "delete", offset }),
    };
    actions[tool]?.();
  }

  listen() {
    window.addEventListener("pointerdown", (event) => this.onPointerDown(event));
    window.addEventListener("pointermove", (event) => this.onPointerMove(event));
    window.addEventListener("pointerup", () => this.onPointerUp());
    // Capture, so arrow keys move the part instead of changing the slide.
    window.addEventListener("keydown", (event) => this.onKeyDown(event), true);
    this.toolbar.addEventListener("click", (event) => this.onToolbar(event));
    this.toolbar.addEventListener("change", (event) => this.onToolbar(event));
    this.editor.deck.on("slidechanged", () => this.select(null));
    window.addEventListener("resize", () => this.selected && this.showToolbar());
  }
}
