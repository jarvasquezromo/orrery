/**
 * Load tabular data for charts: CSV with a header row, a JSON list of rows,
 * or a JSON object of columns. Always returns columns: { name: values[] }.
 */
const cache = new Map();

/**
 * @param {string} value
 * @returns {number | string | null}
 */
function parseCell(value) {
  const text = value.trim();
  if (text === "") {
    return null;
  }
  const number = Number(text);
  return Number.isFinite(number) ? number : text;
}

/**
 * Parse simple CSV (no quoted commas).
 * @param {string} text
 * @returns {Record<string, Array<number | string | null>>}
 */
export function parseCsv(text) {
  const [header, ...rows] = text.trim().split(/\r?\n/);
  const names = header.split(",").map((name) => name.trim());
  const columns = Object.fromEntries(names.map((name) => [name, []]));
  for (const row of rows) {
    const cells = row.split(",");
    names.forEach((name, i) => columns[name].push(parseCell(cells[i] ?? "")));
  }
  return columns;
}

/**
 * Normalize parsed JSON into columns.
 * @param {unknown} json
 */
export function jsonToColumns(json) {
  if (!Array.isArray(json)) {
    return json;
  }
  const columns = {};
  for (const row of json) {
    for (const [key, value] of Object.entries(row)) {
      (columns[key] ??= []).push(value);
    }
  }
  return columns;
}

/**
 * Fetch and parse a data file once per page.
 * @param {string} src path relative to the repo root, e.g. "data/run.csv"
 */
export function loadColumns(src) {
  if (!cache.has(src)) {
    const request = fetch(src).then(async (response) => {
      if (!response.ok) {
        throw new Error(`Cannot load ${src} (${response.status})`);
      }
      const text = await response.text();
      return src.endsWith(".json") ? jsonToColumns(JSON.parse(text)) : parseCsv(text);
    });
    cache.set(src, request);
  }
  return cache.get(src);
}

/**
 * Centered moving average, ignoring missing values.
 * @param {Array<number | null>} values
 * @param {number} window odd number of points
 */
export function smooth(values, window) {
  if (!(window > 1)) {
    return values;
  }
  const half = Math.floor(window / 2);
  return values.map((value, i) => {
    if (value === null) {
      return null;
    }
    const slice = values.slice(Math.max(0, i - half), i + half + 1).filter((v) => v !== null);
    return slice.reduce((sum, v) => sum + v, 0) / slice.length;
  });
}
