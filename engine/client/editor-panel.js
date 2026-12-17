/**
 * The editor panel's markup. Kept apart from the editor's behavior.
 */
const PANEL_HTML = `
  <header class="o-editor__head">
    <span class="o-editor__where"></span>
    <button data-action="close" title="Close (Esc)">×</button>
  </header>
  <div class="o-editor__settings">
    <label>Title<input data-field="title" placeholder="Short name for the overview"></label>
    <label>Layout<select data-field="layout" class="o-editor__layouts"></select></label>
    <label>Time (s)<input data-field="time" type="number" min="0" step="5"></label>
    <label>Chapter<input data-field="section" placeholder="e.g. 02 · Method"></label>
  </div>
  <p class="o-editor__hint"></p>
  <label class="o-editor__grow">Slide
    <textarea data-field="body" spellcheck="true"></textarea>
  </label>
  <label>Speaker notes
    <textarea data-field="notes" rows="6" spellcheck="true"></textarea>
  </label>
  <div class="o-editor__actions">
    <select data-field="newLayout" class="o-editor__layouts" title="Layout of the new slide"></select>
    <button data-action="add">Add after</button>
    <button data-action="box" title="A text box you can drag anywhere">+ Text box</button>
    <button data-action="duplicate">Duplicate</button>
    <button data-action="up" title="Move earlier">↑</button>
    <button data-action="down" title="Move later">↓</button>
    <button data-action="delete" class="o-editor__danger">Delete</button>
  </div>
  <footer class="o-editor__foot">
    <span class="o-editor__status">Saved</span>
    <span><kbd>::: left</kbd> … <kbd>:::</kbd> regions · <kbd>::: step</kbd> click reveal ·
      <a href="docs" target="_blank" data-docs>syntax</a> · <a data-theme>theme</a></span>
  </footer>`;

export function buildPanel() {
  const panel = document.createElement("aside");
  panel.className = "o-editor";
  panel.innerHTML = PANEL_HTML;
  const deck = window.ORRERY.deck;
  panel.querySelector("[data-theme]").href = `/deck/${deck}/theme`;
  panel.querySelector("[data-docs]").href =
    "https://github.com/jarvasquezromo/orrery/blob/main/docs/AUTHORING.md";
  document.body.append(panel);
  return panel;
}

/**
 * Fill both layout selects from the server's layout list.
 * @param {HTMLElement} panel
 * @param {Record<string, { summary: string }>} layouts
 */
export function fillLayoutOptions(panel, layouts) {
  for (const select of panel.querySelectorAll(".o-editor__layouts")) {
    if (select.options.length) {
      continue;
    }
    for (const [name, { summary }] of Object.entries(layouts)) {
      select.add(new Option(name, name));
      select.lastElementChild.title = summary;
    }
  }
  panel.querySelector('[data-field="newLayout"]').value = "content";
}
