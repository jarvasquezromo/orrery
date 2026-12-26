/**
 * The slide layouts. A layout decides where regions go; a slide fills them
 * with `::: region` blocks. Shared by the renderer, the editor, the CLI and
 * the checks, so all of them agree on what exists.
 *
 * Each entry: what it is for, the regions it places (anything outside a
 * region flows into the main area), and the frontmatter options it reads.
 */
export const LAYOUTS = {
  title: {
    summary: "Opening slide: big title, subtitle, and a `meta` block for names.",
    regions: ["meta"],
    options: ["background", "background_dim"],
  },
  section: {
    summary: "Chapter divider: a number or kicker, then the chapter title.",
    regions: [],
    options: ["background", "background_dim"],
  },
  content: {
    summary: "Default: heading and text, lists, a chart or an image, top to bottom.",
    regions: [],
    options: [],
  },
  "two-column": {
    summary: "Heading over two columns, `left` and `right`. `split: 40/60` sets widths.",
    regions: ["left", "right"],
    options: ["split"],
  },
  figure: {
    summary: "A large `media` area (image, video, chart, sim) beside short text.",
    regions: ["media"],
    options: ["side", "split"],
  },
  stats: {
    summary: "Big numbers. Each `stat` block holds a `## number` and one line of text.",
    regions: ["stat"],
    options: [],
  },
  quote: {
    summary: "One statement or quote, large, with an optional attribution line.",
    regions: [],
    options: [],
  },
  full: {
    summary: "Edge to edge `media` with an optional caption over it.",
    regions: ["media"],
    options: ["background", "background_dim"],
  },
  free: {
    summary: "A blank slide: place everything yourself with `::: box` blocks.",
    regions: [],
    options: ["background", "background_dim"],
  },
};

export const LAYOUT_NAMES = Object.keys(LAYOUTS);

/** Block names with a meaning of their own, valid in every layout. */
export const SPECIAL_BLOCKS = {
  notes: "Speaker notes. Shown only in the speaker view (press S).",
  step: "Appears on the next click (a reveal step).",
  card: "A panel on the surface color, for grouping a few lines.",
  caption: "Small source or explanation line under a figure.",
  box: "Placed anywhere: `::: box x=60 y=20 w=30 style=card`. Drag it in the editor.",
};

/**
 * Position of a placed block, in percent of the slide: left edge, top edge,
 * width and (optional) height. Any top-level block accepts them; dragging a
 * part in the editor writes them.
 */
export const PLACEMENT_KEYS = ["x", "y", "w", "h"];

/** Looks a `::: box` can have (`style=`). */
export const BOX_STYLES = ["plain", "card", "accent"];

/** Frontmatter keys every slide may use. */
export const COMMON_OPTIONS = {
  layout: "One of the layouts above. Default: content.",
  title: "Short name shown in the overview, the outline and the editor.",
  time: "Planned seconds for this slide. Drives the pace display.",
  section: "Chapter label shown in the footer from this slide on.",
  backup: "true for slides after the end of the talk (numbered B1, B2...).",
  footer: "false hides the footer on this slide.",
  class: "Extra CSS classes for one-off tweaks (prefer a layout option).",
};
