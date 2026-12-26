---
layout: content
title: Math
time: 45
---
## Equations, typeset offline

A PD controller pushes the error $e = x^\ast - x$ to zero:

$$
F = K_p \, e - K_d \, \dot{x}, \qquad m \ddot{x} = \operatorname{sat}_{F_{\max}}(F)
$$

::: step
Next slide: the same law, running live. Change $K_p$ and $K_d$ while you talk.
:::

::: notes
Math is LaTeX between dollar signs, rendered with KaTeX when the slide is built, so it works without internet.
:::
