---
layout: free
title: Move anything
time: 50
---
::: box x=6.5 y=8 w=80
## Move and resize *anything*
:::

::: box x=6.5 y=24 w=52 h=62
<o-chart src="data/training.csv" x="step" y="reward,baseline" labels="Ours,Baseline" ylabel="Success rate" smooth="5" emphasis="reward"></o-chart>
:::

::: box x=63 y=24 w=31 style=card
- **Drag** a part to move it
- **Corner** to resize
- **Double-click** to edit text
- **Arrows** to nudge
:::

::: box x=63 y=66 w=31 style=accent
Positions are saved in the slide file as x, y, w and h, in percent of the slide.
:::

::: notes
Press E, then drag any part of any slide, including the parts of a layout. Back to layout puts it back. This slide uses the free layout, where everything is a box.
:::
