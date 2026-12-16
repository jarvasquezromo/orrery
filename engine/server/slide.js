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
 *   ::: notes
 *   What to say.
 *   :::
 */
import YAML from "yaml";
import { LAYOUTS } from "../shared/layouts.js";
import { renderMarkdown } from "./markdown.js";

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
const BLOCK_OPEN = /^:::\s*([a-z][\w-]*)\s*$/;
const BLOCK_CLOSE = /^:::\s*$/;
const FENCE = /^\s*```/;

/**
 * Split a slide file into its settings and its body.
 * @param {string} source
 * @returns {{ meta: Record<string, unknown>, body: string }}
 */
export function parseSlideFile(source) {
  const match = source.match(FRONTMATTER);
  if (!match) {
    return { meta: {}, body: source };
  }
  return { meta: YAML.parse(match[1]) ?? {}, body: source.slice(match[0].length) };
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
 * Parse `::: name` ... `:::` blocks into a tree. Fenced code is left alone.
 * @param {string} body
 * @returns {{ name: string, children: Array }} the root block
 */
export function parseBlocks(body) {
  const root = { name: "root", children: [] };
  const stack = [root];
  let lines = [];
  let inFence = false;
  const flush = () => {
    if (lines.length) {
      stack.at(-1).children.push(lines.join("\n"));
    }
    lines = [];
  };
  for (const line of body.split(/\r?\n/)) {
    if (FENCE.test(line)) {
      inFence = !inFence;
    }
    const open = !inFence && line.match(BLOCK_OPEN);
    if (open) {
      flush();
      const block = { name: open[1], children: [] };
      stack.at(-1).children.push(block);
      stack.push(block);
    } else if (!inFence && BLOCK_CLOSE.test(line) && stack.length > 1) {
      flush();
      stack.pop();
    } else {
      lines.push(line);
    }
  }
  flush();
  return root;
}

function renderChildren(children, notes) {
  return children
    .map((child) => (typeof child === "string" ? renderMarkdown(child) : renderBlock(child, notes)))
    .join("\n");
}

function renderBlock(block, notes) {
  if (block.name === "notes") {
    notes.push(renderChildren(block.children, notes));
    return "";
  }
  const inner = renderChildren(block.children, notes);
  if (block.name === "step") {
    return `<div class="fragment o-step">${inner}</div>`;
  }
  return `<div class="o-region o-region--${block.name}">${inner}</div>`;
}

/**
 * Names of the blocks used in a body (for checks and the editor).
 * @param {{ children: Array }} block
 * @returns {Set<string>}
 */
export function blockNames(block, names = new Set()) {
  for (const child of block.children) {
    if (typeof child === "string") {
      continue;
    }
    names.add(child.name);
    blockNames(child, names);
  }
  return names;
}

/** Layouts that place everything outside `media` together, beside it. */
const MEDIA_LAYOUTS = new Set(["figure", "full"]);

function isMedia(child) {
  return typeof child !== "string" && child.name === "media";
}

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
    const rest = renderChildren(
      tree.children.filter((child) => !isMedia(child)),
      notes,
    );
    html = `${media}<div class="o-main">${rest}</div>`;
  } else {
    html = renderChildren(tree.children, notes);
  }
  return { html, notes: notes.join("\n"), blocks: blockNames(tree) };
}

/**
 * Problems a person should fix, found without a browser.
 * @param {Record<string, unknown>} meta
 * @param {Set<string>} blocks
 * @returns {string[]}
 */
export function lintSlide(meta, blocks) {
  const problems = [];
  const layout = meta.layout ?? "content";
  if (!LAYOUTS[layout]) {
    problems.push(`unknown layout "${layout}"`);
  }
  if (meta.time !== undefined && !(Number(meta.time) > 0)) {
    problems.push(`"time" must be a number of seconds, got "${meta.time}"`);
  }
  if (!blocks.has("notes") && !meta.backup) {
    problems.push("no speaker notes");
  }
  return problems;
}
