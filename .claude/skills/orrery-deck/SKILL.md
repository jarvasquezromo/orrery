---
name: orrery-deck
description: Build or edit an Orrery presentation deck in this repo (decks/<deck>/), from an outline, a paper, results in data/, or a request to change slides. Use for any request to make, extend, restyle or fix slides here.
---

# Building an Orrery deck

You write slides as Markdown files; the author watches them in the browser
(`npx orrery dev <deck>`), which reloads when you save. Read AGENTS.md,
docs/AUTHORING.md and docs/STYLE.md once per session.

## 1. Understand the talk

Before writing slides, know: the audience, the slot length, the one message
of the talk, and which results (files in `data/`) and media exist. If the
author gave a paper, notes or an outline, read it. Ask only for what you
cannot find; list `data/` and `media/` yourself.

## 2. Plan before writing

Write the plan as a short list in your reply: one line per slide with its
layout, its message (the heading, as a claim), and its planned seconds. The
times must add up to `target_time`. Get a yes for a new deck; for a small
change, just go ahead.

Choosing layouts:

- a result with a chart → `figure` (chart in `media`, two sentences beside it)
- two things compared → `two-column`
- 2–4 key numbers → `stats`
- new chapter → `section`
- one photo or render → `full`
- an idea built up in steps → `content` with `::: step` blocks
- a label exactly on a figure, or a hand-arranged slide → `::: box x= y= w=`
  on any layout, or the `free` layout (docs/AUTHORING.md, "Placing things
  freely"); keep the author's own positions unless asked

## 3. Write

- New deck: `npx orrery new <deck> --theme <name> --title "…" --minutes N`.
- New slides: `npx orrery add <deck> <layout> --title "…" --after <n>`, then
  edit the created file. This keeps `deck.yaml` in order.
- Every main slide: `time:`, a claim as heading, at most ~30 words of body,
  and `::: notes` with what to say in full sentences.
- Charts read real files with `<o-chart>`; never type numbers into a chart.
  If the data needs reshaping, write a script in `scripts/` that writes to
  `data/`.
- No colors, fonts or sizes in slides. If something cannot be done with the
  layouts and blocks, say so and propose a layout or component change.

## 4. Check and look (required)

```bash
npx orrery check <deck>        # fix every error
npx orrery shot <deck> <n>     # for each slide you changed
```

Open each PNG in `.orrery/shots/<deck>/` and check: nothing cut off or
overlapping, the heading reads as the message, the accent marks the one
important thing, charts have labelled axes with units, the slide is not
crowded. Fix and shoot again until it is right.

## 5. Report

Tell the author which slides you added or changed (numbers and titles), the
planned total time against the target, any warnings you left and why, and
what you need from them (data files, media, a logo).
