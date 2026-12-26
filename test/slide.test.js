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
  assert.deepEqual(parseSlideFile("# Only text"), { meta: {}, body: "# Only text", bodyStart: 0 });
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
  assert.match(left.children[0].text, /::: right/);
  assert.equal(left.children[1].name, "step");
});

test("renderBody moves notes out and makes steps fragments", () => {
  const { html, notes, blocks } = renderBody(
    "Hello\n\n::: step\nLater\n:::\n\n::: notes\nSay hi\n:::",
  );
  assert.match(html, /<div class="fragment o-step"[^>]*><p>Later<\/p>/);
  assert.doesNotMatch(html, /Say hi/);
  assert.match(notes, /Say hi/);
  assert.ok(blocks.has("notes") && blocks.has("step"));
});

test("renderBody puts the media first for figure layouts", () => {
  const { html } = renderBody("Text\n\n::: media\n![a](b.png)\n:::", "figure");
  assert.ok(html.indexOf("o-region--media") < html.indexOf("o-main"));
});

test("lintSlide reports unknown layouts, bad times and missing notes", () => {
  const problems = lintSlide({ layout: "nope", time: "soon" }, "Hi");
  assert.equal(problems.length, 3);
  assert.deepEqual(lintSlide({ layout: "content", time: 30 }, "Hi\n::: notes\nx\n:::"), []);
});

test("lintSlide checks positions and box styles", () => {
  const problems = lintSlide({}, "::: box x=120 style=loud\nHi\n:::\n::: notes\nx\n:::");
  assert.equal(problems.length, 2);
});

test("parseBlocks reads attributes and where each piece starts", () => {
  const body = "Intro\n::: box x=10 y=20.5 style=card\nHi\n:::\n";
  const [text, box] = parseBlocks(body).children;
  assert.deepEqual(text, { text: "Intro", offset: 0 });
  assert.deepEqual(box.attrs, { x: 10, y: 20.5, style: "card" });
  assert.equal(
    body.slice(box.offset, box.offset + box.length),
    "::: box x=10 y=20.5 style=card\nHi\n:::\n",
  );
});

test("renderBody tags top-level parts and places positioned blocks", () => {
  const { html } = renderBody("## Hi\n\n::: box x=10 y=20 w=30 style=card\nNote\n:::");
  assert.match(html, /<h2 data-o-src="0" data-o-len="5">/);
  assert.match(html, /class="o-box o-box--card o-placed" data-o-src="7"/);
  assert.match(html, /--o-x: 10%; --o-y: 20%; --o-w: 30%/);
});
