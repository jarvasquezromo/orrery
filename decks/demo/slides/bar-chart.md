---
layout: two-column
title: Bar chart
time: 45
split: 60/40
---
## Bars, lines or points

::: left
<o-chart src="data/benchmark.csv" x="method" y="train,test" labels="Train,Test" type="bar" ylabel="Success rate" ymax="1"></o-chart>
:::

::: right
```html
<o-chart src="data/benchmark.csv"
  x="method" y="train,test"
  type="bar" ymax="1">
</o-chart>
```

`type` is `line`, `scatter` or `bar`. Colors come from the theme.
:::

::: notes
One attribute changes the chart type. The colors follow the theme, so switching theme restyles every chart.
:::
