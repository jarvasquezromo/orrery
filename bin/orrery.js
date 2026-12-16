#!/usr/bin/env node
/**
 * orrery: the command-line tool. Each command lives in engine/cli/<name>.js
 * and exports `summary`, `usage` and `run(args)`.
 */
import { parseArgs } from "../engine/cli/args.js";

const COMMANDS = ["dev", "new", "add", "layouts", "theme", "check", "shot", "pdf", "build"];

async function loadCommand(name) {
  return import(`../engine/cli/${name}.js`);
}

async function printHelp() {
  console.log("orrery <command> [options]\n");
  for (const name of COMMANDS) {
    const { summary, usage } = await loadCommand(name);
    console.log(`  orrery ${usage}\n      ${summary}`);
  }
  console.log("\nRun `orrery <command> --help` for details. Docs: docs/AUTHORING.md");
}

async function main() {
  const [name, ...rest] = process.argv.slice(2);
  if (!name || name === "help" || name === "--help") {
    return printHelp();
  }
  if (!COMMANDS.includes(name)) {
    console.error(`Unknown command "${name}".`);
    await printHelp();
    process.exit(1);
  }
  const command = await loadCommand(name);
  const args = parseArgs(rest);
  if (args.flags.help) {
    return console.log(`orrery ${command.usage}\n\n${command.help ?? command.summary}`);
  }
  const code = await command.run(args);
  if (typeof code === "number") {
    process.exitCode = code;
  }
}

main().catch((error) => {
  console.error(`orrery: ${error.message}`);
  process.exit(1);
});
