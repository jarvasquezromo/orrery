import assert from "node:assert/strict";
import { test } from "node:test";
import { contrast, parseColor, themeContrastReport } from "../engine/shared/color.js";

test("parseColor reads hex and rgb", () => {
  assert.deepEqual(parseColor("#fff"), { r: 255, g: 255, b: 255, a: 1 });
  assert.deepEqual(parseColor("rgb(1, 2, 3)"), { r: 1, g: 2, b: 3, a: 1 });
  assert.equal(parseColor("blue"), null);
});

test("contrast of black on white is 21", () => {
  assert.equal(Math.round(contrast("#000000", "#ffffff")), 21);
});

test("themeContrastReport flags low contrast", () => {
  const colors = {
    background: "#ffffff",
    surface: "#ffffff",
    text: "#000000",
    muted: "#eeeeee",
    accent: "#ff0000",
  };
  const low = themeContrastReport(colors).filter((row) => !row.ok);
  assert.deepEqual(
    low.map((row) => row.pair),
    ["muted on background"],
  );
});
