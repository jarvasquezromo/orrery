/**
 * Change one part of a slide body: move it, put it back into the layout,
 * replace its text, delete it, style it, or add a new box.
 *
 * A part is a top-level piece of the slide: a `::: block`, or a markdown
 * piece outside blocks (heading, paragraph, list, chart line, …). Parts are
 * addressed by where they start in the body, the `data-o-src` the renderer
 * writes. Every function returns the new body; nothing else in the file
 * changes, so comments and formatting the author wrote stay as they were.
 */
import { BOX_STYLES, PLACEMENT_KEYS } from "../shared/layouts.js";
import { markdownPieces } from "./markdown.js";
import { DEFAULT_BOX, parseBlocks } from "./slide.js";

const GRID = 0.5;
const ATTRIBUTE_ORDER = [...PLACEMENT_KEYS, "style"];

/**
 * Every movable part of a body, in order.
 * @param {string} body
 * @returns {{ kind: "block" | "text", offset: number, length: number, name?: string, attrs?: object }[]}
 */
export function listParts(body) {
  const parts = [];
  for (const child of parseBlocks(body).children) {
    if (child.name === "notes") {
      continue;
    }
    if (child.name !== undefined) {
      const { name, attrs, offset, length } = child;
      parts.push({ kind: "block", name, attrs, offset, length });
      continue;
    }
    for (const { start, raw } of markdownPieces(child.text)) {
      parts.push({ kind: "text", offset: child.offset + start, length: raw.length });
    }
  }
  return parts;
}

function findPart(body, offset) {
  const part = listParts(body).find((candidate) => candidate.offset === offset);
  if (!part) {
    throw new Error(`No slide part starts at ${offset}. The file changed; reload the slide.`);
  }
  return part;
}

const splice = (body, offset, length, text) =>
  body.slice(0, offset) + text + body.slice(offset + length);

function endOfLine(body, offset) {
  const end = body.indexOf("\n", offset);
  return end < 0 ? body.length : end;
}

function formatValue(value) {
  return /[\s"]/.test(String(value)) ? `"${String(value).replaceAll('"', "'")}"` : String(value);
}

/**
 * The opening line of a block: `::: box x=10 y=20 w=30 style=card`.
 * @param {string} name
 * @param {Record<string, string | number>} attrs
 */
export function formatOpenLine(name, attrs) {
  const keys = [
    ...ATTRIBUTE_ORDER.filter((key) => attrs[key] !== undefined),
    ...Object.keys(attrs).filter(
      (key) => !ATTRIBUTE_ORDER.includes(key) && attrs[key] !== undefined,
    ),
  ];
  const text = keys.map((key) => `${key}=${formatValue(attrs[key])}`).join(" ");
  return `::: ${name}${text ? ` ${text}` : ""}`;
}

/**
 * Snap a rectangle to the grid and keep it on the slide. Height is optional.
 * @param {{ x: number, y: number, w: number, h?: number }} rect
 */
export function snapRect(rect) {
  const snap = (value) => Math.min(100, Math.max(0, Math.round(value / GRID) * GRID));
  const snapped = { x: snap(rect.x), y: snap(rect.y), w: Math.max(GRID * 4, snap(rect.w)) };
  if (Number.isFinite(rect.h)) {
    snapped.h = Math.max(GRID * 4, snap(rect.h));
  }
  return snapped;
}

function withoutPlacement(attrs) {
  return Object.fromEntries(Object.entries(attrs).filter(([key]) => !PLACEMENT_KEYS.includes(key)));
}

/** Where the inside of a block starts and ends (between its two ::: lines). */
function innerRange(body, part) {
  const start = Math.min(endOfLine(body, part.offset) + 1, part.offset + part.length);
  const raw = body.slice(part.offset, part.offset + part.length).replace(/\n$/, "");
  const end = part.offset + raw.lastIndexOf("\n") + 1;
  return { start, end: Math.max(start, end) };
}

/**
 * Give a part a position. A block gets x/y/w/h on its opening line; a piece
 * of markdown is wrapped in a `::: box` at that position.
 * @param {string} body
 * @param {number} offset
 * @param {{ x: number, y: number, w: number, h?: number }} rect
 */
export function placePart(body, offset, rect) {
  const part = findPart(body, offset);
  const place = snapRect(rect);
  if (part.kind === "block") {
    const attrs = { ...place, ...withoutPlacement(part.attrs) };
    return splice(body, offset, endOfLine(body, offset) - offset, formatOpenLine(part.name, attrs));
  }
  const raw = body.slice(offset, offset + part.length);
  return splice(body, offset, part.length, `${formatOpenLine("box", place)}\n${raw}\n:::`);
}

/**
 * Put a part back into the layout: a block loses its position; a box is
 * unwrapped, so its text flows where it stands in the file.
 * @param {string} body
 * @param {number} offset
 */
export function resetPart(body, offset) {
  const part = findPart(body, offset);
  if (part.kind === "text") {
    return body;
  }
  if (part.name === "box") {
    const { start, end } = innerRange(body, part);
    const length = body.slice(offset, offset + part.length).replace(/\n$/, "").length;
    return splice(body, offset, length, body.slice(start, end).replace(/\n$/, ""));
  }
  const line = formatOpenLine(part.name, withoutPlacement(part.attrs));
  return splice(body, offset, endOfLine(body, offset) - offset, line);
}

/**
 * Replace what a part says: the markdown of a piece, or the inside of a block.
 * @param {string} body
 * @param {number} offset
 * @param {string} text
 */
export function replacePartText(body, offset, text) {
  const part = findPart(body, offset);
  const clean = text.replace(/\s+$/, "");
  if (part.kind === "text") {
    return splice(body, offset, part.length, clean);
  }
  const { start, end } = innerRange(body, part);
  return splice(body, start, end - start, clean ? `${clean}\n` : "");
}

/**
 * Remove a part from the slide.
 * @param {string} body
 * @param {number} offset
 */
export function deletePart(body, offset) {
  const part = findPart(body, offset);
  const before = body.slice(0, offset).replace(/\n+$/, "\n");
  const after = body.slice(offset + part.length).replace(/^\n+/, "\n");
  return before + after;
}

/**
 * Set a box's look.
 * @param {string} body
 * @param {number} offset
 * @param {string} style one of BOX_STYLES
 */
export function setPartStyle(body, offset, style) {
  const part = findPart(body, offset);
  if (part.kind !== "block" || !BOX_STYLES.includes(style)) {
    throw new Error(`Only a box can take a style (${BOX_STYLES.join(", ")}).`);
  }
  const attrs = { ...part.attrs, style: style === "plain" ? undefined : style };
  return splice(body, offset, endOfLine(body, offset) - offset, formatOpenLine(part.name, attrs));
}

/**
 * Add a box before the speaker notes (or at the end).
 * @param {string} body
 * @param {{ x: number, y: number, w: number, h?: number }} [rect]
 * @param {string} [text]
 */
export function addBox(body, rect = DEFAULT_BOX, text = "New text") {
  const box = `${formatOpenLine("box", snapRect(rect))}\n${text}\n:::\n`;
  const notes = parseBlocks(body).children.find((child) => child.name === "notes");
  if (notes) {
    const head = body.slice(0, notes.offset).replace(/\n*$/, "\n\n");
    return `${head}${box}\n${body.slice(notes.offset)}`;
  }
  return `${body.replace(/\n*$/, "\n\n")}${box}`;
}

/** The operations the editor can ask for, by name. */
export const PART_OPERATIONS = {
  place: (body, input) => placePart(body, input.offset, input.rect),
  reset: (body, input) => resetPart(body, input.offset),
  text: (body, input) => replacePartText(body, input.offset, String(input.text ?? "")),
  delete: (body, input) => deletePart(body, input.offset),
  style: (body, input) => setPartStyle(body, input.offset, input.style),
  add: (body, input) => addBox(body, input.rect, input.text),
  // Undo: the editor sends back the text it had before a change.
  restore: (_body, input) => String(input.body ?? ""),
};
