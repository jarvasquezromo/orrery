import assert from "node:assert/strict";
import { test } from "node:test";
import { parseArgs } from "../engine/cli/args.js";
import { formatTime } from "../engine/cli/check-static.js";
import { parseSlideSpec } from "../engine/cli/shot.js";
import { slugify } from "../engine/server/edit.js";
import { splitColumns } from "../engine/server/page.js";
import { ROOT, safeJoin } from "../engine/server/paths.js";
import { stripDeckPrefix } from "../engine/server/server.js";

test("parseArgs reads positionals and flags", () => {
  assert.deepEqual(parseArgs(["demo", "--out", "x", "--strict", "--theme=paper"]), {
    positional: ["demo"],
    flags: { out: "x", strict: true, theme: "paper" },
  });
});

test("slide specs and times", () => {
  assert.deepEqual(parseSlideSpec("2-4", 5), [2, 3, 4]);
  assert.throws(() => parseSlideSpec("9", 5));
  assert.equal(formatTime(125), "2:05");
});

test("slugify and splitColumns", () => {
  assert.equal(slugify("Why muscles?"), "why-muscles");
  assert.equal(splitColumns("40/60"), "40fr 60fr");
});

test("safeJoin refuses paths that leave the folder", () => {
  assert.equal(safeJoin(ROOT, "../etc/passwd"), null);
  assert.ok(safeJoin(ROOT, "data/x.csv").startsWith(ROOT));
});

test("deck asset paths map to the repo root", () => {
  assert.equal(stripDeckPrefix("deck/demo/vendor/reveal/reveal.css"), "vendor/reveal/reveal.css");
  assert.equal(stripDeckPrefix("deck/demo/theme"), "deck/demo/theme");
});
