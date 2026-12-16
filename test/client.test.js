import assert from "node:assert/strict";
import { test } from "node:test";
import { extent, formatTick, niceTicks } from "../engine/client/components/scale.js";
import { jsonToColumns, parseCsv, smooth } from "../engine/client/data.js";
import { joinNotes, splitNotes } from "../engine/client/editor.js";

test("parseCsv returns numeric columns", () => {
  assert.deepEqual(parseCsv("step,r\n0,1.5\n10,\n"), { step: [0, 10], r: [1.5, null] });
});

test("jsonToColumns accepts rows or columns", () => {
  assert.deepEqual(jsonToColumns([{ a: 1 }, { a: 2 }]), { a: [1, 2] });
  assert.deepEqual(jsonToColumns({ a: [1] }), { a: [1] });
});

test("smooth averages neighbours and keeps gaps", () => {
  assert.deepEqual(smooth([0, 3, 6, null], 3), [1.5, 3, 4.5, null]);
});

test("niceTicks gives round values", () => {
  assert.deepEqual(niceTicks(0, 1, 5), [0, 0.2, 0.4, 0.6, 0.8, 1]);
  assert.equal(formatTick(2500000), "2.5M");
  assert.deepEqual(extent([3, 3]), [2, 4]);
});

test("speaker notes split out and join back", () => {
  const body = "## Hi\n\n::: notes\nSay it\n:::\n";
  const { main, notes } = splitNotes(body);
  assert.equal(main, "## Hi");
  assert.equal(notes, "Say it");
  assert.equal(joinNotes(main, notes), "\n## Hi\n\n::: notes\nSay it\n:::\n");
});
