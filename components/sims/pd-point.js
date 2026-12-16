/**
 * A point mass (think: a hovercraft seen from above) tracking a target that
 * jumps every few seconds, with a PD controller and a force limit.
 */
export const meta = {
  title: "PD control of a point mass",
  description: "Tune the gains and see overshoot, speed and saturation.",
};

export const params = [
  { key: "kp", label: "Kp", unit: "N/m", min: 0, max: 40, step: 0.5, value: 10 },
  { key: "kd", label: "Kd", unit: "N·s/m", min: 0, max: 12, step: 0.1, value: 2 },
  { key: "mass", label: "Mass", unit: "kg", min: 0.5, max: 5, step: 0.1, value: 1 },
  { key: "force", label: "Force limit", unit: "N", min: 1, max: 40, step: 1, value: 15 },
  { key: "noise", label: "Disturbance", unit: "N", min: 0, max: 5, step: 0.1, value: 0 },
];

const ARENA = 1; // metres from the centre to each wall
const JUMP_EVERY = 3; // seconds
const TRAIL_POINTS = 360;
const SEED = 7;

/** Small deterministic random generator, so every run looks the same. */
function random(state) {
  state.seed = (state.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(state.seed ^ (state.seed >>> 15), 1 | state.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function newTarget(state) {
  return [(random(state) * 2 - 1) * ARENA * 0.8, (random(state) * 2 - 1) * ARENA * 0.8];
}

export function init() {
  const state = { seed: SEED, pos: [0, 0], vel: [0, 0], force: [0, 0], time: 0, trail: [] };
  state.target = newTarget(state);
  return state;
}

function controlForce(state, p) {
  const raw = [0, 1].map(
    (i) =>
      p.kp * (state.target[i] - state.pos[i]) -
      p.kd * state.vel[i] +
      (random(state) * 2 - 1) * p.noise,
  );
  const norm = Math.hypot(...raw);
  return norm > p.force ? raw.map((f) => (f * p.force) / norm) : raw;
}

export function step(state, p, dt) {
  state.time += dt;
  if (state.time >= JUMP_EVERY) {
    state.time = 0;
    state.target = newTarget(state);
  }
  state.force = controlForce(state, p);
  for (const i of [0, 1]) {
    state.vel[i] += (state.force[i] / p.mass) * dt;
    state.pos[i] = Math.max(-ARENA, Math.min(ARENA, state.pos[i] + state.vel[i] * dt));
  }
}

function toScreen(view) {
  const size = Math.min(view.width, view.height) * 0.9;
  const cx = view.width / 2;
  const cy = view.height / 2;
  return { size, map: ([x, y]) => [cx + (x / ARENA) * (size / 2), cy - (y / ARENA) * (size / 2)] };
}

export function draw(ctx, state, p, view) {
  const { colors } = view;
  const { size, map } = toScreen(view);
  const [px, py] = map(state.pos);
  const [tx, ty] = map(state.target);
  state.trail.push([px, py]);
  if (state.trail.length > TRAIL_POINTS) {
    state.trail.shift();
  }

  ctx.strokeStyle = colors.line;
  ctx.lineWidth = 2;
  ctx.strokeRect(view.width / 2 - size / 2, view.height / 2 - size / 2, size, size);

  ctx.strokeStyle = colors.muted;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  state.trail.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.strokeStyle = colors.accent2;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(tx - 18, ty);
  ctx.lineTo(tx + 18, ty);
  ctx.moveTo(tx, ty - 18);
  ctx.lineTo(tx, ty + 18);
  ctx.stroke();

  const arrow = 6; // pixels per newton
  ctx.strokeStyle = colors.text;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px + state.force[0] * arrow, py - state.force[1] * arrow);
  ctx.stroke();

  ctx.fillStyle = colors.accent;
  ctx.beginPath();
  ctx.arc(px, py, 20, 0, 2 * Math.PI);
  ctx.fill();
}

export function readouts(state) {
  const error = Math.hypot(state.target[0] - state.pos[0], state.target[1] - state.pos[1]);
  return [
    { label: "Error", value: `${(error * 100).toFixed(0)} cm` },
    { label: "Force", value: `${Math.hypot(...state.force).toFixed(1)} N` },
  ];
}
