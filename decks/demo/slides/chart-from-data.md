---
layout: figure
title: Chart from a file
time: 60
side: left
split: 62/38
---
::: media
<o-chart src="data/training.csv" x="step" y="reward,baseline,no_prior" labels="Ours,Baseline,No prior" xlabel="Training steps" ylabel="Success rate" smooth="5" emphasis="reward"></o-chart>
:::

## Charts read your files

Put a CSV or JSON in `data/` and point a chart at its columns.

`emphasis` draws one series in the accent color and mutes the rest.

::: caption
Example data from examples/data/training.csv, used until data/training.csv exists.
:::

::: notes
data/ is gitignored, so your results never end up in the repo. Until you add your own file, the chart falls back to the example data.
:::
