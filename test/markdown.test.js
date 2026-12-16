import assert from "node:assert/strict";
import { test } from "node:test";
import { renderMarkdown } from "../engine/server/markdown.js";

test("inline and display math are typeset", () => {
  const html = renderMarkdown("Error $e = x$ and\n\n$$F = ma$$");
  assert.match(html, /class="katex"/);
  assert.match(html, /<div class="o-math">/);
});

test("dollar amounts and code are not math", () => {
  const html = renderMarkdown("It costs $5 and $6. `echo $HOME`");
  assert.doesNotMatch(html, /katex/);
  assert.match(html, /<code>echo \$HOME<\/code>/);
});

test("a chart alone in a paragraph is unwrapped", () => {
  const html = renderMarkdown('<o-chart src="a.csv"></o-chart>');
  assert.match(html.trim(), /^<o-chart/);
});
