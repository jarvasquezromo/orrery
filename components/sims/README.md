# Simulations

Each file here is one simulation that a slide can show with
`<o-sim name="<file name without .js>"></o-sim>`. Orrery builds the sliders,
the play/pause and reset buttons, runs a fixed time step (240 Hz) and only
runs while the slide is on screen.

## Template

```js
/** One line: what this simulation shows. */
export const meta = { title: "Name", description: "What to look at." };

// One slider per entry. `resets: true` restarts the simulation on change.
export const params = [
  { key: "gain", label: "Gain", unit: "1/s", min: 0, max: 10, step: 0.1, value: 2 },
];

// Return the initial state from the parameter values.
export function init(p) {
  return { x: 1, v: 0 };
}

// Advance the state by dt seconds. Mutate `state`; return nothing.
export function step(state, p, dt) {
  state.v += -p.gain * state.x * dt;
  state.x += state.v * dt;
}

// Draw on a 2D canvas. view = { width, height, colors }.
// Use view.colors (bg, text, muted, accent, accent2, line, series[]),
// never hard-coded colors, so the simulation follows the theme.
export function draw(ctx, state, p, view) {
  ctx.fillStyle = view.colors.accent;
  ctx.fillRect(view.width / 2 + state.x * 100, view.height / 2, 20, 20);
}

// Optional: values shown under the sliders.
export function readouts(state, p) {
  return [{ label: "Position", value: state.x.toFixed(2) }];
}
```

## Rules

- Physics in `step`, pictures in `draw`. `draw` may append to a trail but
  must not change the physics.
- Units in every parameter label. SI units unless the field uses others.
- Deterministic: use a seeded random generator (see `pd-point.js`), so a
  rehearsal and the talk look the same.
- Keep it small. If a model is big, precompute it in Python, save the
  trajectory to `data/`, and replay it.

## Slide options

| Attribute  | Meaning                                   |
| ---------- | ----------------------------------------- |
| `name`     | file name in this folder, without `.js`   |
| `params`   | start values, e.g. `params="kp=20, kd=1"` |
| `controls` | `right` (default), `bottom` or `none`     |
| `autoplay` | `false` to start paused                   |
