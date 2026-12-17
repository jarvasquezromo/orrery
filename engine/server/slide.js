/**
 * One slide file: frontmatter + markdown with `::: block` regions.
 *
 *   ---
 *   layout: two-column
 *   time: 45
 *   ---
 *   # Heading
 *   ::: left
 *   Text
 *   :::
 *   ::: box x=60 y=20 w=30 style=card
 *   A note placed anywhere on the slide.
 *   :::
 *   ::: notes
 *   What to say.
 *   :::
 *
 * Every top-level part of the rendered slide carries `data-o-src` (where it
 * starts in the body) and `data-o-len` (its length), so the editor can move or
 * change exactly that part of the file. See parts.js.
 */
import YAML from "yaml";
import { BOX_STYLES, LAYOUTS, PLACEMENT_KEYS } from "../shared/layouts.js";
import { markdownPieces, renderMarkdown, tagFirstElement } from "./markdown.js";

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
const BLOCK_OPEN = /^:::[ \t]*([a-z][\w-]*)((?:[ \t]+[\w-]+=(?:"[^"]*"|\S+))*)[ \t]*\r?$/;
const BLOCK_CLOSE = /^:::[ \t]*\r?$/;
const ATTRIBUTE = /([\w-]+)=(?:"([^"]*)"|(\S+))/g;
const FENCE = /^\s*```/;

/** Where a new box goes when it has no position yet (percent of the slide). */
export const DEFAULT_BOX = { x: 35, y: 40, w: 30 };

/**
 * Split a slide file into its settings and its body.
 * @param {string} source
 * @returns {{ meta: Record<string, unknown>, body: string, bodyStart: number }}
 */
export function parseSlideFile(source) {
  const match = source.match(FRONTMATTER);
  if (!match) {
    return { meta: {}, body: source, bodyStart: 0 };
  }
  return {
    meta: YAML.parse(match[1]) ?? {},
    body: source.slice(match[0].length),
    bodyStart: match[0].length,
  };
}

/**
 * Write settings and body back into one file.
 * @param {Record<string, unknown>} meta
 * @param {string} body
 */
export function formatSlideFile(meta, body) {
  const entries = Object.entries(meta).filter(([, v]) => v !== undefined && v !== "");
  if (entries.length === 0) {
    return body;
  }
  const yaml = YAML.stringify(Object.fromEntries(entries)).trimEnd();
  return `---\n${yaml}\n---\n${body.replace(/^\n*/, "\n")}`;
}

/**
 * `x=62 y=18 style=card` -> { x: 62, y: 18, style: "card" }
 * @param {string} text
 */
export function parseAttributes(text = "") {
  const attributes = {};
  for (const [, key, quoted, bare] of text.matchAll(ATTRIBUTE)) {
    const value = quoted ?? bare;
    attributes[key] = value !== "" && Number.isFinite(Number(value)) ? Number(value) : value;
  }
  return attributes;
}

/**
 * Parse `::: name attrs` ... `:::` blocks into a tree, remembering where each
 * piece starts in the body. Fenced code is left alone.
 * Text children are { text, offset }; blocks are
 * { name, attrs, offset, length, children }.
 * @param {string} body
 */
export function parseBlocks(body) {
  const root = { name: "root", attrs: {}, offset: 0, length: body.length, children: [] };
  const stack = [root];
  let lines = [];
  let linesStart = 0;
  let inFence = false;
  let position = 0;
  const flush = () => {
    if (lines.length) {
      stack.at(-1).children.push({ text: lines.join("\n"), offset: linesStart });
    }
    lines = [];
  };
  for (const line of body.split("\n")) {
    const lineEnd = Math.min(position + line.length + 1, body.length);
    if (FENCE.test(line)) {
      inFence = !inFence;
    }
    const open = !inFence && line.match(BLOCK_OPEN);
    if (open) {
      flush();
      const block = {
        name: open[1],
        attrs: parseAttributes(open[2]),
        offset: position,
        children: [],
      };
      stack.at(-1).children.push(block);
      stack.push(block);
    } else if (!inFence && BLOCK_CLOSE.test(line) && stack.length > 1) {
      flush();
      const block = stack.pop();
      block.length = lineEnd - block.offset;
    } else {
      if (lines.length === 0) {
        linesStart = position;
      }
      lines.push(line);
    }
    position = lineEnd;
  }
  flush();
  for (const unclosed of stack.slice(1)) {
    unclosed.length = body.length - unclosed.offset;
  }
  return root;
}

const isBlock = (child) => child.name !== undefined;

/**
 * True when a block has a position on the slide (or is a box, which always has one).
 * @param {{ name?: string, attrs?: object }} child
 */
export function isPlaced(child) {
  return isBlock(child) && (child.name === "box" || child.attrs.x !== undefined);
}

function placementStyle(child) {
  const place = child.name === "box" ? { ...DEFAULT_BOX, ...child.attrs } : child.attrs;
  return PLACEMENT_KEYS.filter((key) => Number.isFinite(place[key]))
    .map((key) => `--o-${key}: ${place[key]}%`)
    .join("; ");
}

function renderText(child, depth) {
  if (depth > 0) {
    return renderMarkdown(child.text);
  }
  return markdownPieces(child.text)
    .map(({ start, raw }) => {
      const where = `data-o-src="${child.offset + start}" data-o-len="${raw.length}"`;
      return tagFirstElement(renderMarkdown(raw), where);
    })
    .join("\n");
}

function blockClasses(block) {
  if (block.name === "step") {
    return "fragment o-step";
  }
  if (block.name === "box") {
    const style = BOX_STYLES.includes(block.attrs.style) ? block.attrs.style : "plain";
    return `o-box o-box--${style}`;
  }
  return `o-region o-region--${block.name}`;
}

function renderBlock(block, notes, depth) {
  if (block.name === "notes") {
    notes.push(renderChildren(block.children, notes, depth + 1));
    return "";
  }
  const inner = renderChildren(block.children, notes, depth + 1);
  const placed = isPlaced(block);
  const classes = `${blockClasses(block)}${placed ? " o-placed" : ""}`;
  const where =
    depth === 0
      ? ` data-o-src="${block.offset}" data-o-len="${block.length}" data-o-block="${block.name}"`
      : "";
  const style = placed ? ` style="${placementStyle(block)}"` : "";
  return `<div class="${classes}"${where}${style}>${inner}</div>`;
}

function renderChildren(children, notes, depth = 0) {
  return children
    .map((child) => (isBlock(child) ? renderBlock(child, notes, depth) : renderText(child, depth)))
    .join("\n");
}

/**
 * Names of the blocks used in a body (for checks and the editor).
 * @param {{ children: Array }} block
 * @returns {Set<string>}
 */
export function blockNames(block, names = new Set()) {
  for (const child of block.children.filter(isBlock)) {
    names.add(child.name);
    blockNames(child, names);
  }
  return names;
}

/** Layouts that place everything outside `media` together, beside it. */
const MEDIA_LAYOUTS = new Set(["figure", "full"]);

const isMedia = (child) => isBlock(child) && child.name === "media" && !isPlaced(child);

/**
 * Render a slide body.
 * @param {string} body
 * @param {string} [layout]
 * @returns {{ html: string, notes: string, blocks: Set<string> }}
 */
export function renderBody(body, layout = "content") {
  const tree = parseBlocks(body);
  const notes = [];
  let html;
  if (MEDIA_LAYOUTS.has(layout)) {
    const media = renderChildren(tree.children.filter(isMedia), notes);
    const placed = renderChildren(tree.children.filter(isPlaced), notes);
    const rest = renderChildren(
      tree.children.filter((child) => !isMedia(child) && !isPlaced(child)),
      notes,
    );
    html = `${media}${placed}<div class="o-main">${rest}</div>`;
  } else {
    html = renderChildren(tree.children, notes);
  }
  return { html, notes: notes.join("\n"), blocks: blockNames(tree) };
}

function lintPlacement(tree, problems) {
  for (const block of tree.children.filter(isBlock)) {
    for (const key of PLACEMENT_KEYS) {
      const value = block.attrs[key];
      if (value !== undefined && !(Number.isFinite(value) && value >= 0 && value <= 100)) {
        problems.push(`::: ${block.name} ${key}=${value} must be a number from 0 to 100`);
      }
    }
    if (block.attrs.style !== undefined && !BOX_STYLES.includes(block.attrs.style)) {
      problems.push(
        `::: ${block.name} style=${block.attrs.style} is not one of ${BOX_STYLES.join(", ")}`,
      );
    }
  }
}

/**
 * Problems a person should fix, found without a browser.
 * @param {Record<string, unknown>} meta
 * @param {string} body
 * @returns {string[]}
 */
export function lintSlide(meta, body) {
  const problems = [];
  const layout = meta.layout ?? "content";
  if (!LAYOUTS[layout]) {
    problems.push(`unknown layout "${layout}"`);
  }
  if (meta.time !== undefined && !(Number(meta.time) > 0)) {
    problems.push(`"time" must be a number of seconds, got "${meta.time}"`);
  }
  const tree = parseBlocks(body);
  lintPlacement(tree, problems);
  if (!blockNames(tree).has("notes") && !meta.backup) {
    problems.push("no speaker notes");
  }
  return problems;
}
