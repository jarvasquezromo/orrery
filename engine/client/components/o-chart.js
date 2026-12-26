/**
 * <o-chart>: a chart drawn from a CSV or JSON file, in the theme's colors.
 *
 *   <o-chart src="data/training.csv" x="step" y="reward,baseline"
 *            labels="Ours,Baseline" ylabel="Reward" smooth="5"
 *            emphasis="reward"></o-chart>
 *
 * Attributes: src, x, y (comma list), type (line | scatter | bar), labels,
 * xlabel, ylabel, ymin, ymax, smooth (points in the moving average),
 * emphasis (series drawn in the accent color; the others are muted).
 */
import { loadColumns, smooth } from "../data.js";
import { extent, formatTick, linear, niceTicks } from "./scale.js";
import { themeColors } from "./theme-colors.js";

const FONT_SIZE = 26;
const MARGIN = { top: 24, right: 40, bottom: 70, left: 110 };
const END_LABEL_SPACE = 210;
const LABEL_GAP = 34;
const POINT_RADIUS = 6;

function list(value) {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function optionalNumber(value) {
  return value === null || value === "" ? undefined : Number(value);
}

function readSpec(el) {
  const ys = list(el.getAttribute("y"));
  const labels = list(el.getAttribute("labels"));
  return {
    src: el.getAttribute("src"),
    x: el.getAttribute("x"),
    ys,
    labels: ys.map((y, i) => labels[i] ?? y),
    type: el.getAttribute("type") ?? "line",
    smooth: Number(el.getAttribute("smooth") ?? 0),
    xlabel: el.getAttribute("xlabel") ?? "",
    ylabel: el.getAttribute("ylabel") ?? "",
    ymin: optionalNumber(el.getAttribute("ymin")),
    ymax: optionalNumber(el.getAttribute("ymax")),
    emphasis: list(el.getAttribute("emphasis")),
  };
}

function buildSeries(columns, spec) {
  const xs = columns[spec.x];
  if (!xs) {
    throw new Error(`No column "${spec.x}" in ${spec.src}`);
  }
  return spec.ys.map((name, i) => {
    if (!columns[name]) {
      throw new Error(`No column "${name}" in ${spec.src}`);
    }
    const ys = smooth(columns[name], spec.smooth);
    const points = xs.map((x, j) => [x, ys[j]]).filter(([, y]) => y !== null);
    return { name, label: spec.labels[i], points };
  });
}

function seriesStyle(series, index, spec, colors) {
  if (spec.emphasis.length === 0) {
    return { color: colors.series[index % colors.series.length], width: 4 };
  }
  return spec.emphasis.includes(series.name)
    ? { color: colors.accent, width: 5 }
    : { color: colors.muted, width: 3 };
}

const text = (x, y, content, attrs = "") =>
  `<text x="${x}" y="${y}" ${attrs}>${String(content).replace(/</g, "&lt;")}</text>`;

function axes({ x, y, xTicks, yTicks, box, spec, categorical }) {
  const parts = [];
  for (const tick of yTicks) {
    const py = y(tick);
    parts.push(
      `<line class="o-chart__grid" x1="${box.left}" x2="${box.right}" y1="${py}" y2="${py}"/>`,
    );
    parts.push(text(box.left - 16, py + 9, formatTick(tick), 'text-anchor="end"'));
  }
  for (const tick of xTicks) {
    const label = categorical ? tick.label : formatTick(tick);
    parts.push(
      text(x(categorical ? tick.at : tick), box.bottom + 40, label, 'text-anchor="middle"'),
    );
  }
  parts.push(
    `<line class="o-chart__axis" x1="${box.left}" x2="${box.right}" y1="${box.bottom}" y2="${box.bottom}"/>`,
  );
  if (spec.ylabel) {
    const cy = (box.top + box.bottom) / 2;
    parts.push(text(28, cy, spec.ylabel, `text-anchor="middle" transform="rotate(-90 28 ${cy})"`));
  }
  if (spec.xlabel) {
    parts.push(
      text((box.left + box.right) / 2, box.bottom + 68, spec.xlabel, 'text-anchor="middle"'),
    );
  }
  return parts.join("");
}

function spreadLabels(labels, minGap) {
  const sorted = [...labels].sort((a, b) => a.y - b.y);
  for (let i = 1; i < sorted.length; i += 1) {
    sorted[i].y = Math.max(sorted[i].y, sorted[i - 1].y + minGap);
  }
  return sorted;
}

function chartBox(size, spec, endLabels) {
  const bottomExtra = spec.xlabel ? 30 : 0;
  return {
    left: MARGIN.left,
    right: size.width - MARGIN.right - (endLabels ? END_LABEL_SPACE : 0),
    top: MARGIN.top,
    bottom: size.height - MARGIN.bottom - bottomExtra,
  };
}

function lineChart(series, spec, size, colors) {
  const endLabels = series.length > 1 || spec.labels[0] !== spec.ys[0];
  const box = chartBox(size, spec, endLabels);
  const allX = series.flatMap((s) => s.points.map(([px]) => px));
  const allY = series.flatMap((s) => s.points.map(([, py]) => py));
  const x = linear(extent(allX), [box.left, box.right]);
  const yDomain = extent(allY, { min: spec.ymin, max: spec.ymax });
  const y = linear(yDomain, [box.bottom, box.top]);
  const parts = [
    axes({ x, y, xTicks: niceTicks(...extent(allX)), yTicks: niceTicks(...yDomain), box, spec }),
  ];
  const labels = [];
  series.forEach((s, i) => {
    const { color, width } = seriesStyle(s, i, spec, colors);
    if (spec.type === "scatter") {
      parts.push(
        s.points
          .map(
            ([px, py]) =>
              `<circle cx="${x(px)}" cy="${y(py)}" r="${POINT_RADIUS}" fill="${color}"/>`,
          )
          .join(""),
      );
    } else {
      const d = s.points
        .map(([px, py], j) => `${j ? "L" : "M"}${x(px).toFixed(1)} ${y(py).toFixed(1)}`)
        .join("");
      parts.push(
        `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round"/>`,
      );
    }
    const last = s.points.at(-1);
    if (endLabels && last) {
      labels.push({ y: y(last[1]) + 9, label: s.label, color });
    }
  });
  for (const label of spreadLabels(labels, LABEL_GAP)) {
    parts.push(
      text(box.right + 16, label.y, label.label, `fill="${label.color}" class="o-chart__label"`),
    );
  }
  return parts.join("");
}

function barChart(series, spec, size, colors) {
  const box = chartBox(size, spec, false);
  const categories = series[0].points.map(([cx]) => cx);
  const allY = series.flatMap((s) => s.points.map(([, py]) => py)).concat(0);
  const yDomain = extent(allY, { min: spec.ymin, max: spec.ymax });
  const y = linear(yDomain, [box.bottom, box.top]);
  const band = (box.right - box.left) / categories.length;
  const barWidth = (band * 0.7) / series.length;
  const x = (at) => box.left + band * (at + 0.5);
  const xTicks = categories.map((label, at) => ({ label, at }));
  const parts = [
    axes({ x, y, xTicks, yTicks: niceTicks(...yDomain), box, spec, categorical: true }),
  ];
  series.forEach((s, i) => {
    const { color } = seriesStyle(s, i, spec, colors);
    s.points.forEach(([, py], at) => {
      const left = box.left + band * at + band * 0.15 + barWidth * i;
      const top = Math.min(y(py), y(0));
      parts.push(
        `<rect x="${left}" y="${top}" width="${barWidth - 4}" height="${Math.abs(y(py) - y(0))}" fill="${color}"/>`,
      );
    });
  });
  if (series.length > 1) {
    series.forEach((s, i) => {
      const { color } = seriesStyle(s, i, spec, colors);
      parts.push(text(box.left + i * 260, box.top - 4, `■ ${s.label}`, `fill="${color}"`));
    });
  }
  return parts.join("");
}

class OChart extends HTMLElement {
  connectedCallback() {
    this.observer = new ResizeObserver(() => this.render());
    this.observer.observe(this);
    this.onTheme = () => this.render();
    document.addEventListener("orrery:theme", this.onTheme);
  }

  disconnectedCallback() {
    this.observer?.disconnect();
    document.removeEventListener("orrery:theme", this.onTheme);
  }

  async render() {
    const size = { width: this.clientWidth, height: this.clientHeight };
    if (!size.width || !size.height) {
      return;
    }
    const spec = readSpec(this);
    try {
      const series = buildSeries(await loadColumns(spec.src), spec);
      const draw = spec.type === "bar" ? barChart : lineChart;
      const body = draw(series, spec, size, themeColors());
      this.innerHTML = `<svg class="o-chart__svg" viewBox="0 0 ${size.width} ${size.height}" font-size="${FONT_SIZE}">${body}</svg>`;
    } catch (error) {
      this.innerHTML = `<div class="o-error">Chart: ${error.message}</div>`;
    }
  }
}

customElements.define("o-chart", OChart);
