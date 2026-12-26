# Orrery

Themeable HTML presentations with live data and simulations. Edit slides in
the browser, plot real results, run simulations on stage, and build decks hand
in hand with an AI using the built-in guide, style rules and tools.

![A chart drawn from a CSV file](docs/images/chart.png)

| ![Title slide](docs/images/title.png) | ![Live simulation with sliders](docs/images/simulation.png) |
| ------------------------------------- | ----------------------------------------------------------- |

## Why

Slides for research talks keep the same problems: plots pasted as pictures
that go stale, simulations shown as videos, decks you can only edit in
PowerPoint, and speaker notes that live somewhere else. In Orrery:

- **A slide is a short text file**: settings on top, Markdown below. Easy to
  diff, review and write with an AI.
- **Charts read your data files**: change the CSV and the chart updates.
- **Simulations run on the slide**, with sliders you can move while you talk.
- **Edit in the browser** (press **E**): drag, resize and edit any part of a
  slide, and add text boxes anywhere. Every change is saved to the file.
- **Pick a theme** (press **T**): presets, your own colors and fonts, a live
  preview and a contrast check.
- **Speaker view** (press **S**): notes, timer and pace against the planned
  time of each slide.
- **Your data stays yours**: `data/` and `media/` are gitignored.
- **Built for working with an AI**: [AGENTS.md](AGENTS.md), a Claude skill,
  a style guide, `orrery check` and `orrery shot` so the AI can test and
  _see_ its slides.

It runs on [reveal.js](https://revealjs.com), so navigation, the overview,
the speaker view and PDF printing are well tested.

## Start

You need [Node.js](https://nodejs.org) 20 or newer, and Google Chrome for the
`check`, `shot` and `pdf` commands.

1. Click **Use this template** on GitHub (or clone this repo), then:

   ```bash
   npm install
   npx orrery dev demo --open
   ```

   The demo deck explains every feature. Press **E** on any slide to see how
   it is made.

2. Make your own deck:

   ```bash
   npx orrery new my-talk --theme paper --title "My talk" --minutes 15
   npx orrery dev my-talk --open
   ```

3. Put your data in `data/` and your images, videos and logo in `media/`.
   Set the logo in `decks/my-talk/deck.yaml` with `logo: media/logo.svg`.

## A slide

```markdown
---
layout: figure
time: 60
---

::: media
<o-chart src="data/training.csv" x="step" y="reward,baseline"
         labels="Ours,Baseline" ylabel="Success rate" emphasis="reward"></o-chart>
:::

## Our method learns _twice as fast_

Same budget, same environment, three seeds each.

::: notes
Point at the gap at one million steps.
:::
```

Nine layouts (`title`, `section`, `content`, `two-column`, `figure`,
`stats`, `quote`, `full`, `free`), blocks for notes, click steps, cards,
captions and freely placed boxes, charts, simulations, math and code. Full reference:
[docs/AUTHORING.md](docs/AUTHORING.md).

## Commands

| Command                           | What it does                                                  |
| --------------------------------- | ------------------------------------------------------------- |
| `npx orrery dev [deck] --open`    | present and edit in the browser, with live reload             |
| `npx orrery new <deck>`           | new deck from the starter (`--theme`, `--title`, `--minutes`) |
| `npx orrery add <deck> <layout>`  | add a slide (`--title`, `--after n`)                          |
| `npx orrery layouts`              | list layouts, blocks and settings                             |
| `npx orrery theme list` / `set`   | list themes, set a deck's theme and colors                    |
| `npx orrery check <deck>`         | missing files, overflow, small text, contrast, timing         |
| `npx orrery shot <deck> [n\|all]` | PNG of slides, for you or the AI to look at                   |
| `npx orrery pdf <deck>`           | PDF, one page per slide (`--notes` for a handout)             |
| `npx orrery build <deck>`         | static site in `dist/` to host or share                       |

## Working with an AI

Open the repo in Claude Code (or another coding assistant) and ask for what
you want, for example:

> Make a 12-minute deck for our group meeting from `notes/results.md`. Use
> the paper theme. Plot `data/eval.csv` against the baseline.

The assistant reads [AGENTS.md](AGENTS.md) (Claude Code also gets the
`orrery-deck` skill), plans the slides, writes them, runs `orrery check`,
takes screenshots with `orrery shot`, looks at them and fixes what is off.
With `orrery dev` open you watch the slides change as it works, and you can
fix any wording yourself with **E**.

## Simulations

A simulation is one JavaScript file in `components/sims/` with its
parameters, a step function and a draw function. Orrery adds the sliders and
runs it only while its slide is shown. See
[components/sims/README.md](components/sims/README.md); `pendulum.js` and
`pd-point.js` are complete examples.

## Clean code

The engine follows [docs/STYLE.md](docs/STYLE.md), enforced by ESLint,
Prettier, Stylelint, ruff and unit tests. `npm run check` runs them all plus
a check of the demo deck; a pre-commit hook and GitHub Actions run them too.

```
engine/shared/    pure modules used by server and browser
engine/server/    parse and render slides, dev server, edit API
engine/client/    reveal.js setup, editor, theme picker, components, CSS
engine/cli/       one file per command
themes/           theme presets (YAML)
components/sims/  simulations
decks/            your talks
data/ media/      your files (gitignored)
```

## Thanks

Inspired by a friend's hand-built HTML research talks. Built on
[reveal.js](https://revealjs.com), [KaTeX](https://katex.org) and
[marked](https://marked.js.org). Fonts are from
[Fontsource](https://fontsource.org) under the SIL Open Font License.

## License

[MIT](LICENSE)
