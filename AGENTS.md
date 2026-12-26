# AGENTS.md

Instructions for AI assistants (Claude Code, Codex, Cursor, …) working in this
repository. People are welcome to read it too.

Orrery turns folders of short Markdown files into HTML presentations with live
charts and simulations. You will mostly do one of two jobs:

1. **Write or edit a deck**: change files in `decks/<deck>/`.
2. **Change the engine**: layouts, components, themes or tools.

Read [docs/AUTHORING.md](docs/AUTHORING.md) for the slide syntax and
[docs/STYLE.md](docs/STYLE.md) for the design and code rules before you start.

## Map

| Path                       | What it is                                                      |
| -------------------------- | --------------------------------------------------------------- |
| `decks/<deck>/deck.yaml`   | Deck settings and the **ordered list** of slide files           |
| `decks/<deck>/slides/*.md` | One slide per file: YAML settings, then Markdown                |
| `data/`, `media/`          | The author's data and media. **Gitignored.** Never commit them. |
| `examples/data/`           | Small sample data; `data/x` falls back to `examples/data/x`     |
| `themes/*.yaml`            | Theme presets: colors, fonts, shape                             |
| `components/sims/*.js`     | Simulations for `<o-sim>` (see its README)                      |
| `engine/shared/`           | Pure modules used by server and browser (layouts, color, theme) |
| `engine/server/`           | Node: parse and render slides, dev server, edit API             |
| `engine/client/`           | Browser: reveal.js setup, editor, chart and sim components, CSS |
| `engine/cli/`              | One file per `orrery` command                                   |
| `engine/templates/`        | Page template, starter deck, one starter file per layout        |
| `scripts/`                 | Python data preparation (ruff-checked)                          |
| `test/`                    | Unit tests (`node --test`)                                      |

## Commands

```bash
npx orrery layouts                     # layouts, blocks and settings
npx orrery new <deck> --theme paper    # new deck from the starter
npx orrery add <deck> <layout> --title "Name" --after 3
npx orrery check <deck>                # REQUIRED after every deck change
npx orrery shot <deck> 4               # PNG of slide 4 in .orrery/shots/<deck>/
npx orrery dev <deck>                  # the author's live view (they run this)
npm run check                          # REQUIRED after every engine change
```

## Working on a deck

1. Read `deck.yaml` and the slides around the one you change. Match their
   tone, level of detail and chapter labels.
2. Make new slides with `npx orrery add`, so the file is listed in
   `deck.yaml` and starts from the right layout.
3. Every main slide has `time:` (seconds) and a `::: notes` block with what
   the speaker says. Notes are full sentences; the slide is not.
4. Run `npx orrery check <deck>`. Fix every error. Fix warnings unless the
   author decided otherwise ("uses example data" is expected until they add
   their files).
5. **Look at your work.** Run `npx orrery shot <deck> <n>` for every slide you
   changed and open the PNG. Check that nothing overlaps, nothing is cut off,
   the hierarchy is clear and the slide follows docs/STYLE.md. Fix and shoot
   again until it is right. Do not report a slide as done without this.
6. If the author has `orrery dev` open, the page reloads by itself when you
   save. Tell them which slides changed.

### Placing things

- Prefer layouts. They keep slides consistent and survive edits. Use
  `::: box x= y= w=` (or `x y w h` on a layout block) for callouts, labels
  on figures, or when the author asks for an exact position.
- Positions are percent of the slide. Keep 6 % from the left and right edges
  and leave the bottom 8 % for the footer.
- The author may have moved parts by hand in the editor; keep their `x y w h`
  unless they ask you to change the arrangement.
- `orrery check` warns when a placed part covers another. Check the
  screenshot: a label on a chart can be intended, text on text never is.

### Data

- Charts read CSV or JSON from `data/` with `<o-chart>`. If the author asks
  for a chart from a file you cannot see, ask for the file or its columns;
  never invent numbers.
- Put data-cleaning code in `scripts/` (Python, ruff) and write the output
  to `data/`. Do not paste data into slides.

### Never

- Never write colors, fonts or pixel sizes into a slide. Use layouts,
  blocks and the theme. If a slide needs a new look, propose a layout or a
  block (see below).
- Never commit anything in `data/` or `media/`, or change `.gitignore` to do so.
- Never add a logo file yourself. The author sets `logo:` in `deck.yaml`.
- Never delete slides the author did not ask you to delete. The editor's
  "Delete" moves files to `.orrery/trash/`; do the same if asked.

## Working on the engine

- Follow docs/STYLE.md (code part). The linters enforce most of it.
- A new layout needs: an entry in `engine/shared/layouts.js`, a block in
  `engine/client/styles/layouts.css`, a starter in
  `engine/templates/layouts/<name>.md`, and a slide that uses it in the
  demo deck.
- A new component is a custom element `o-<name>` in
  `engine/client/components/`, registered in `engine/client/main.js`, styled
  in `components.css`, documented in docs/AUTHORING.md and shown in the
  demo deck.
- A new simulation is one file in `components/sims/` following its README.
- Keep `engine/shared/` free of Node and browser APIs.
- Run `npm run check` (lint, format, tests, demo deck check) before you
  say you are done. If you changed how slides look, also run
  `npx orrery shot demo all` and look at the pictures.

## Commits

Small commits with conventional messages: `feat:`, `fix:`, `docs:`,
`refactor:`, `test:`, `chore:`. The pre-commit hook runs lint, format and
tests; do not skip it with `--no-verify`.
