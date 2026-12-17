# Writing slides

A deck is a folder in `decks/`. `deck.yaml` holds the settings and the order
of the slides; each slide is one Markdown file in `slides/`.

```
decks/my-talk/
├── deck.yaml
└── slides/
    ├── title.md
    ├── problem.md
    └── result.md
```

## deck.yaml

```yaml
title: Learning to hover # browser tab and PDF title
author: Your Name
theme: midnight # a preset name, or the form below
logo: media/logo.svg # null shows a "Your logo" placeholder while editing
target_time: 900 # seconds; the speaker view paces you against it
slides: # order of the talk
  - title.md
  - problem.md
  - result.md
```

A theme with your own changes on top of a preset (the theme picker, **T**,
writes this for you):

```yaml
theme:
  name: paper
  mode: light
  colors: { accent: "#7c3aed" }
  fonts: { heading: Fraunces }
  shape: { radius: 8 }
```

Color keys: `background`, `surface`, `text`, `muted`, `accent`, `accent_2`,
`line`, `series` (list of chart colors). Fonts: `Inter`, `IBM Plex Sans`,
`Source Serif 4`, `Fraunces`, `JetBrains Mono`, `System`.

## A slide

```markdown
---
layout: two-column
title: Method
time: 60
section: 02 · Method
split: 40/60
---

## The controller tracks the target in _0.4 s_

::: left

- PD on position
- Force limit 15 N
  :::

::: right
<o-chart src="data/tracking.csv" x="t" y="error" ylabel="Error (m)"></o-chart>
:::

::: step
Next: what happens when we add a disturbance.
:::

::: notes
Point at the overshoot first, then at the settling time.
:::
```

### Settings (the part between `---`)

| Key              | Meaning                                                        |
| ---------------- | -------------------------------------------------------------- |
| `layout`         | see below; default `content`                                   |
| `title`          | short name for the overview and the editor                     |
| `time`           | planned seconds for this slide                                 |
| `section`        | chapter label in the footer, kept until the next `section:`    |
| `backup`         | `true` for slides after the end of the talk (numbered B1, B2…) |
| `footer`         | `false` hides the footer                                       |
| `split`          | column widths for `two-column` and `figure`, e.g. `40/60`      |
| `side`           | `figure`: `left` (default) or `right` for the media            |
| `background`     | image or video behind the slide (`title`, `section`, `full`)   |
| `background_dim` | 0 to 1, how much to darken the background (default 0.45)       |

### Layouts

| Layout       | Use it for                                   | Regions         |
| ------------ | -------------------------------------------- | --------------- |
| `title`      | the opening slide                            | `meta`          |
| `section`    | chapter dividers (`### 01` then `# Title`)   |                 |
| `content`    | heading, text, lists, one chart or sim       |                 |
| `two-column` | heading over two columns                     | `left`, `right` |
| `figure`     | a big chart, image, video or sim beside text | `media`         |
| `stats`      | big numbers (`## 273` then one line each)    | `stat` (repeat) |
| `quote`      | one statement, large                         |                 |
| `full`       | media edge to edge with a caption over it    | `media`         |
| `free`       | a blank slide: everything is a placed `box`  | `box` (repeat)  |

Run `npx orrery layouts` for the same list from the code.

### Blocks

A block starts with `::: name` and ends with `:::` on its own line. Blocks
can be nested. `:::` inside code blocks is left alone.

| Block          | Meaning                                  |
| -------------- | ---------------------------------------- |
| `::: notes`    | speaker notes (speaker view, **S**)      |
| `::: step`     | appears on the next click                |
| `::: card`     | a panel on the surface color             |
| `::: caption`  | small source or explanation line         |
| `::: box`      | placed anywhere (see below)              |
| layout regions | `left`, `right`, `media`, `stat`, `meta` |

### Text

Markdown as usual: `##` headings, lists, **bold**, `code`, tables, images
`![alt](media/photo.jpg)`. `*word*` in a heading colors it with the accent.
Math: `$e = x^\ast - x$` inline, `$$ … $$` on its own lines (KaTeX, offline).
Write `\$` for a literal dollar sign next to a number.

## Placing things freely

Layouts arrange a slide for you. When you want something exactly somewhere
(a label on a chart, a note in a corner), place it:

```markdown
::: box x=62 y=18 w=30 style=card
Peak at **1.2 M steps**
:::
```

- `x`, `y`: left and top edge, `w`, `h`: width and height, all in percent
  of the slide. `h` is optional; without it the box is as tall as its text.
- `style`: `plain` (default), `card` or `accent`. Colors come from the theme.
- A box can hold anything a slide can: text, a list, a chart, a simulation.
- Any other top-level block takes the same `x y w h`, so layout parts can be
  placed too: `::: media x=5 y=20 w=55 h=65`.

### In the editor

With the editor open (**E**), every part of the slide can be arranged. The
tools for the selected part are in the panel, so nothing covers the slide.

| Do this                      | What happens                                               |
| ---------------------------- | ---------------------------------------------------------- |
| click a part, or Tab to it   | selects it (heading, paragraph, list, column, chart, box…) |
| drag it                      | moves it; the position is saved in the file                |
| pull the corner              | resizes it                                                 |
| arrow keys (Shift: big)      | nudge it by 0.5 % (5 %)                                    |
| double-click, or Enter       | edit its text in place; Ctrl/Cmd+Enter saves, Esc cancels  |
| **Add text box**             | adds a new box                                             |
| panel: style, **Delete box** | change a box's look, or remove it (also the Delete key)    |
| panel: **Back to layout**    | removes the position, so the layout places it again        |
| Ctrl/Cmd+Z                   | undoes the last change to this slide                       |

Click steps (`::: step`) are all shown while the editor is open, marked with
a thin line on their left, so you can arrange them too.

Moving a block (a column, the media area, a stat) adds `x y w h` to its
`:::` line. Moving loose text (a heading or a paragraph) wraps it in a
`::: box`. **Back to layout** undoes either, exactly. `orrery check` warns
when a placed part covers another one.

## Charts: `<o-chart>`

```html
<o-chart
  src="data/training.csv"
  x="step"
  y="reward,baseline"
  labels="Ours,Baseline"
  xlabel="Steps"
  ylabel="Reward"
  smooth="5"
  emphasis="reward"
></o-chart>
```

| Attribute         | Meaning                                                 |
| ----------------- | ------------------------------------------------------- |
| `src`             | CSV or JSON file (see `data/README.md`)                 |
| `x`, `y`          | column for the x axis; comma list of columns to plot    |
| `type`            | `line` (default), `scatter`, `bar` (x is a category)    |
| `labels`          | display names for the `y` columns                       |
| `xlabel`,`ylabel` | axis titles, with units                                 |
| `ymin`, `ymax`    | fix the y range                                         |
| `smooth`          | moving-average window in points                         |
| `emphasis`        | columns drawn in the accent color; the others are muted |

Always write the closing `</o-chart>`. The chart fills its region.

## Simulations: `<o-sim>`

```html
<o-sim name="pd-point" params="kp=20, kd=1" controls="right"></o-sim>
```

`name` is a file in `components/sims/`. `controls` is `right`, `bottom` or
`none`; `autoplay="false"` starts paused. How to write a simulation:
[components/sims/README.md](../components/sims/README.md).

## Video and images

```markdown
![Rollout](media/rollout.jpg)

<video src="media/rollout.mp4" data-autoplay loop muted></video>
```

Files in `media/` and `data/` stay on your machine (gitignored).

## In the browser (`npx orrery dev my-talk`)

| Key       | Action                                                |
| --------- | ----------------------------------------------------- |
| → / Space | next step or slide                                    |
| E         | editor: drag, resize and edit the parts of this slide |
| T         | theme picker with live preview and contrast check     |
| S         | speaker view: notes, timer, pace against `time:`      |
| O / Esc   | overview                                              |
| G         | go to slide number                                    |
| F         | fullscreen                                            |
| ?         | all keys                                              |

The editor saves to the slide's file as you type. Files changed by anything
else (an AI, your text editor) reload the page by themselves.

## Sharing

- `npx orrery pdf my-talk` → `.orrery/my-talk.pdf` (`--notes` adds notes pages)
- `npx orrery build my-talk` → `dist/my-talk/`, a static site with only the
  data and media the slides use. Host it (GitHub Pages, any web server) or
  try it with `npx serve dist/my-talk`.
