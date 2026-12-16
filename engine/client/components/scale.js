/**
 * Linear scales and readable tick values for charts.
 */
const TICK_STEPS = [1, 2, 2.5, 5, 10];

/**
 * Round tick values covering [min, max] with about `count` ticks.
 * @param {number} min
 * @param {number} max
 * @param {number} count
 * @returns {number[]}
 */
export function niceTicks(min, max, count = 5) {
  if (min === max) {
    return [min];
  }
  const raw = (max - min) / count;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = magnitude * TICK_STEPS.find((s) => s * magnitude >= raw);
  const first = Math.ceil(min / step) * step;
  const ticks = [];
  for (let value = first; value <= max + step * 1e-9; value += step) {
    ticks.push(Number(value.toPrecision(12)));
  }
  return ticks;
}

/**
 * Map [d0, d1] onto [r0, r1].
 * @returns {(value: number) => number}
 */
export function linear([d0, d1], [r0, r1]) {
  const span = d1 - d0 || 1;
  return (value) => r0 + ((value - d0) / span) * (r1 - r0);
}

/**
 * Short label for a tick: 12000 -> "12k", 0.25 -> "0.25".
 * @param {number} value
 */
export function formatTick(value) {
  const abs = Math.abs(value);
  if (abs >= 1e6) {
    return `${Number((value / 1e6).toPrecision(3))}M`;
  }
  if (abs >= 1e3) {
    return `${Number((value / 1e3).toPrecision(3))}k`;
  }
  return String(Number(value.toPrecision(3)));
}

/**
 * Data extent with an optional fixed bound.
 * @param {number[]} values
 * @param {{ min?: number, max?: number }} fixed
 * @returns {[number, number]}
 */
export function extent(values, fixed = {}) {
  const finite = values.filter(Number.isFinite);
  const lo = fixed.min ?? Math.min(...finite);
  const hi = fixed.max ?? Math.max(...finite);
  return lo === hi ? [lo - 1, hi + 1] : [lo, hi];
}
