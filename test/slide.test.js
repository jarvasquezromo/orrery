import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatSlideFile,
  lintSlide,
  parseBlocks,
  parseSlideFile,
  renderBody,
} from "../engine/server/slide.js";

test("parseSlideFile splits settings from the body", () => {
  const { meta, body } = parseSlideFile("---\nlayout: stats\ntime: 30\n---\n## Hi\n");
  assert.deepEqual(meta, { layout: "stats", time: 30 });
  assert.equal(body, "## Hi\n");
});

test("parseSlideFile without settings keeps everything as body", () => {
  assert.deepEqual(parseSlideFile("# Only text"), { meta: {}, body: "# Only text" });
});

test("formatSlideFile round-trips and drops empty settings", () => {
  const source = formatSlideFile({ layout: "content", title: "" }, "## Hi\n");
  assert.equal(source, "---\nlayout: content\n---\n\n## Hi\n");
  assert.deepEqual(parseSlideFile(source).meta, { layout: "content" });
});

test("parseBlocks nests blocks and ignores ::: inside code fences", () => {
  const tree = parseBlocks("::: left\n```\n::: right\n```\n::: step\nx\n:::\n:::");
  const left = tree.children[0];
  assert.equal(left.name, "left");
  assert.match(left.children[0], /::: right/);
  assert.equal(left.children[1].name, "step");
});

test("renderBody moves notes out and makes steps fragments", () => {
  const { html, notes, blocks } = renderBody(
    "Hello\n\n::: step\nLater\n:::\n\n::: notes\nSay hi\n:::",
  );
  assert.match(html, /<div class="fragment o-step"><p>Later<\/p>/);
  assert.doesNotMatch(html, /Say hi/);
  assert.match(notes, /Say hi/);
  assert.ok(blocks.has("notes") && blocks.has("step"));
});

test("renderBody puts the media first for figure layouts", () => {
  const { html } = renderBody("Text\n\n::: media\n![a](b.png)\n:::", "figure");
  assert.ok(html.indexOf("o-region--media") < html.indexOf("o-main"));
});

test("lintSlide reports unknown layouts, bad times and missing notes", () => {
  const problems = lintSlide({ layout: "nope", time: "soon" }, new Set());
  assert.equal(problems.length, 3);
  assert.deepEqual(lintSlide({ layout: "content", time: 30 }, new Set(["notes"])), []);
});
