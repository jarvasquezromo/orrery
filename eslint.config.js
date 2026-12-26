import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["node_modules/", "dist/", ".orrery/"] },
  js.configs.recommended,
  {
    files: ["bin/**/*.js", "engine/server/**/*.js", "engine/cli/**/*.js", "test/**/*.js", "*.js"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["engine/client/**/*.js", "components/**/*.js"],
    languageOptions: { globals: globals.browser },
  },
  {
    // Functions here are serialized and run inside the page by Playwright.
    files: ["engine/cli/browser.js", "engine/cli/check.js", "engine/cli/check-page.js"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    rules: {
      "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "no-var": "error",
      "prefer-const": "error",
      eqeqeq: ["error", "always"],
      curly: ["error", "all"],
      "no-console": ["error", { allow: ["warn", "error"] }],
      complexity: ["warn", 12],
      "max-lines-per-function": ["warn", { max: 60, skipBlankLines: true, skipComments: true }],
      "max-depth": ["warn", 3],
    },
  },
  {
    files: ["bin/**/*.js", "engine/cli/**/*.js"],
    rules: { "no-console": "off" },
  },
];
