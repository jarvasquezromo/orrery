import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addBox,
  deletePart,
  formatOpenLine,
  listParts,
  placePart,
  replacePartText,
  resetPart,
  setPartStyle,
  snapRect,
} from "../engine/server/parts.js";

const BODY = "\n## Heading\n\nA paragraph.\n\n::: left\n- one\n:::\n\n::: notes\nSay it.\n:::\n";
const [HEADING, PARAGRAPH, LEFT] = listParts(BODY);

test("listParts finds markdown pieces and blocks, not notes", () => {
  assert.deepEqual(
    listParts(BODY).map((part) => part.kind),
    ["text", "text", "block"],
  );
  assert.equal(BODY.slice(HEADING.offset, HEADING.offset + HEADING.length), "## Heading");
});

test("placing a markdown piece wraps it in a box; resetting unwraps it", () => {
  const placed = placePart(BODY, HEADING.offset, { x: 10.2, y: 5, w: 40 });
  assert.match(placed, /::: box x=10 y=5 w=40\n## Heading\n:::/);
  assert.equal(resetPart(placed, HEADING.offset), BODY);
});

test("placing a block writes its position; resetting removes it", () => {
  const placed = placePart(BODY, LEFT.offset, { x: 5, y: 30, w: 40, h: 50 });
  assert.match(placed, /::: left x=5 y=30 w=40 h=50\n/);
  assert.equal(resetPart(placed, LEFT.offset), BODY);
});

test("text, delete, style and add change only their part", () => {
  assert.match(replacePartText(BODY, LEFT.offset, "- uno\n- dos"), /::: left\n- uno\n- dos\n:::/);
  assert.match(replacePartText(BODY, HEADING.offset, "## New"), /^\n## New\n\nA paragraph/);
  assert.doesNotMatch(deletePart(BODY, PARAGRAPH.offset), /A paragraph/);
  const boxed = placePart(BODY, HEADING.offset, { x: 1, y: 1, w: 20 });
  assert.match(setPartStyle(boxed, HEADING.offset, "card"), /::: box x=1 y=1 w=20 style=card/);
  assert.throws(() => setPartStyle(BODY, LEFT.offset, "loud"));
  assert.match(addBox(BODY), /::: box x=35 y=40 w=30\nNew text\n:::\n\n::: notes/);
});

test("a stale offset is refused with a clear message", () => {
  assert.throws(() => placePart(BODY, 3, { x: 0, y: 0, w: 10 }), /reload the slide/);
});

test("snapRect snaps to the grid and keeps parts on the slide", () => {
  assert.deepEqual(snapRect({ x: -4, y: 10.26, w: 140 }), { x: 0, y: 10.5, w: 100 });
  assert.equal(formatOpenLine("box", { w: 3, x: 1, note: "a b" }), '::: box x=1 w=3 note="a b"');
});

test("restore puts back the text the editor remembered (undo)", async () => {
  const { PART_OPERATIONS } = await import("../engine/server/parts.js");
  const moved = placePart(BODY, HEADING.offset, { x: 1, y: 1, w: 20 });
  assert.equal(PART_OPERATIONS.restore(moved, { body: BODY }), BODY);
});
