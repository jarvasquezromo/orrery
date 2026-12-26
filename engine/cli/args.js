/**
 * Minimal argument parsing: positionals, `--flag`, `--key value`, `--key=value`.
 * @param {string[]} argv
 * @returns {{ positional: string[], flags: Record<string, string | true> }}
 */
export function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith("--")) {
      positional.push(arg);
      continue;
    }
    const [key, inline] = arg.slice(2).split(/=(.*)/s);
    const next = argv[i + 1];
    if (inline !== undefined) {
      flags[key] = inline;
    } else if (next !== undefined && !next.startsWith("--")) {
      flags[key] = argv[(i += 1)];
    } else {
      flags[key] = true;
    }
  }
  return { positional, flags };
}

/**
 * The deck name from the first positional, with a clear error when missing.
 * @param {{ positional: string[] }} args
 * @param {string} usage
 */
export function requireDeck(args, usage) {
  const deck = args.positional[0];
  if (!deck) {
    throw new Error(`Missing deck name. Usage: orrery ${usage}`);
  }
  return deck;
}
