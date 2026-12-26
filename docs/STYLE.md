# Style guide

Two parts: how slides should look and read, and how the code is written.
Tools enforce what they can (`orrery check`, ESLint, Prettier, Stylelint,
ruff); the rest is on the author and the AI.

## Slides

1. **One message per slide.** The heading states it as a sentence or a
   claim ("Self-play doubles the win rate"), not a topic ("Results").
2. **No small text.** Nothing under 24 px on the 1920 × 1080 slide.
   `orrery check` flags it. If it does not fit, split the slide.
3. **Few words.** At most about 30 words of body text, at most five bullets.
   Everything else goes in the speaker notes.
4. **One accent.** The accent color marks the one thing to look at: the key
   number, our method's curve (`emphasis=`), one word in the heading
   (`*word*`). Everything else is text or muted.
5. **Show data, label it directly.** Charts label their lines at the end
   instead of using a legend; axes say what and in which unit. Write where
   the data comes from in a `::: caption`.
6. **Animate only to explain.** Use `::: step` to reveal an argument in the
   order you say it. No decorative motion.
7. **Plan the time.** Every main slide has `time:`. The deck's
   `target_time` is the slot you have; `orrery check` compares the sum.
8. **Notes are the script.** Write what you will say in `::: notes`, in full
   sentences. Questions you expect go there too.
9. **Readable for everyone.** Text contrast at least 4.5:1 (3:1 for large
   text). Never use color as the only difference between two things.
10. **Layouts first, then place.** Use a layout for the structure; place
    boxes only for callouts and labels, or when a slide truly needs a custom
    arrangement. Placed parts must not cover each other (`orrery check`).
11. **Real data only.** Charts read files. Never type numbers into a chart
    or invent results.

## Code

### General

- **Names say what things are.** `slideIndex`, not `i2`; `MIN_FONT_PX`, not
  `24`. No abbreviations except well-known ones (`dt`, `px`, `id`).
- **Small functions that do one thing.** ESLint warns above 60 lines and
  complexity 12. Split before you get there.
- **No magic numbers.** Name constants at the top of the file.
- **No dead code.** No commented-out code, no unused exports, no TODOs
  without an issue.
- **Comment why, not what.** Every file starts with a short comment saying
  what it is for. Public functions get a JSDoc line with their parameters.
- **One source of truth.** Layouts live in `engine/shared/layouts.js`;
  theme variables in `engine/shared/theme-css.js`. Read from there, do not
  copy lists.
- **Fail clearly.** Errors say what is wrong and how to fix it
  ("Unknown theme "x". Available: …").

### JavaScript

- ES modules, `const` by default, `===`, braces on every block.
- Formatting is Prettier's (`npm run format`). Do not hand-format.
- Browser code uses no framework and no build step. Server and CLI code use
  only Node built-ins plus the dependencies in `package.json`. Adding a
  dependency needs a reason in the commit message.
- Components are custom elements named `o-<name>` and read colors from the
  theme (`theme-colors.js`), never hard-coded.

### CSS

- Every color, font and radius comes from a `--o-*` variable.
- Class names follow `o-block__element--modifier` (Stylelint enforces it).
- Sizes are for a 1920 × 1080 slide; reveal.js scales the whole slide.

### Python (`scripts/`)

- PEP 8 via ruff (`ruff check scripts && ruff format scripts`), type hints,
  Google-style docstrings.
- Scripts read from wherever the data lives and write to `data/`.
- Standard library first; import optional packages inside the function
  that needs them, so `--help` works without them.

### Tests and checks

- Pure logic (parsing, colors, scales, paths) has unit tests in `test/`.
- `npm run check` must pass before every commit (the pre-commit hook runs
  lint, format and tests).
- Visual changes are checked by looking: `npx orrery shot demo all`.
