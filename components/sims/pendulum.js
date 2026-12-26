/**
 * Damped pendulum. A small, complete example of an Orrery simulation.
 */
export const meta = {
  title: "Damped pendulum",
  description: "A mass on a rigid rod with gravity and viscous damping.",
};

export const params = [
  { key: "length", label: "Length", unit: "m", min: 0.3, max: 2, step: 0.05, value: 1 },
  { key: "damping", label: "Damping", unit: "1/s", min: 0, max: 1.5, step: 0.05, value: 0.15 },
  { key: "gravity", label: "Gravity", unit: "m/s²", min: 1, max: 25, step: 0.1, value: 9.81 },
  {
    key: "angle",
    label: "Start angle",
    unit: "°",
    min: 5,
    max: 175,
    step: 5,
    value: 70,
    resets: true,
  },
];

const MAX_LENGTH = 2;
const TRAIL_POINTS = 240;
const BOB_RADIUS = 22;
const DEG = Math.PI / 180;

export function init(p) {
  return { theta: p.angle * DEG, omega: 0, trail: [] };
}

export function step(state, p, dt) {
  const alpha = -(p.gravity / p.length) * Math.sin(state.theta) - p.damping * state.omega;
  state.omega += alpha * dt;
  state.theta += state.omega * dt;
}

function bobPosition(state, p, view) {
  const pivot = { x: view.width / 2, y: view.height * 0.12 };
  const scale = (view.height * 0.78) / MAX_LENGTH;
  return {
    pivot,
    x: pivot.x + Math.sin(state.theta) * p.length * scale,
    y: pivot.y + Math.cos(state.theta) * p.length * scale,
  };
}

export function draw(ctx, state, p, view) {
  const { colors } = view;
  const bob = bobPosition(state, p, view);
  state.trail.push([bob.x, bob.y]);
  if (state.trail.length > TRAIL_POINTS) {
    state.trail.shift();
  }

  ctx.lineWidth = 3;
  ctx.strokeStyle = colors.accent2;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  state.trail.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.strokeStyle = colors.muted;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(bob.pivot.x, bob.pivot.y);
  ctx.lineTo(bob.x, bob.y);
  ctx.stroke();

  ctx.fillStyle = colors.text;
  ctx.fillRect(bob.pivot.x - 40, bob.pivot.y - 6, 80, 6);
  ctx.fillStyle = colors.accent;
  ctx.beginPath();
  ctx.arc(bob.x, bob.y, BOB_RADIUS, 0, 2 * Math.PI);
  ctx.fill();
}

export function readouts(state, p) {
  const period = 2 * Math.PI * Math.sqrt(p.length / p.gravity);
  return [
    { label: "Angle", value: `${((state.theta / DEG) % 360).toFixed(0)}°` },
    { label: "Small-angle period", value: `${period.toFixed(2)} s` },
  ];
}
