import { COMMON_OPTIONS, LAYOUTS, SPECIAL_BLOCKS } from "../shared/layouts.js";

export const summary = "List layouts, blocks and slide settings.";
export const usage = "layouts";

export async function run() {
  console.log("Layouts (frontmatter `layout:`)\n");
  for (const [name, { summary: text, regions, options }] of Object.entries(LAYOUTS)) {
    console.log(`  ${name.padEnd(11)} ${text}`);
    if (regions.length) {
      console.log(`  ${"".padEnd(11)} regions: ${regions.map((r) => `::: ${r}`).join(", ")}`);
    }
    if (options.length) {
      console.log(`  ${"".padEnd(11)} options: ${options.join(", ")}`);
    }
  }
  console.log("\nBlocks for every layout\n");
  for (const [name, text] of Object.entries(SPECIAL_BLOCKS)) {
    console.log(`  ::: ${name.padEnd(8)} ${text}`);
  }
  console.log("\nSettings for every slide\n");
  for (const [name, text] of Object.entries(COMMON_OPTIONS)) {
    console.log(`  ${name.padEnd(9)} ${text}`);
  }
  console.log("\nStarter files: engine/templates/layouts/<layout>.md");
}
