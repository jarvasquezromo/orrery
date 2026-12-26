/**
 * The editor panel's markup. Kept apart from the editor's behavior.
 */
const PANEL_HTML = `
  <header class="o-editor__head">
    <span class="o-editor__where"></span>
    <button data-action="close" title="Close the editor (Esc)" aria-label="Close the editor">×</button>
  </header>
  <div class="o-editor__settings">
    <label>Title<input data-field="title" placeholder="Name in the overview"></label>
    <label>Layout<select data-field="layout" class="o-editor__layouts"></select></label>
    <label>Planned seconds<input data-field="time" type="number" min="0" step="5"></label>
    <label>Chapter<input data-field="section" placeholder="02 Method"></label>
  </div>
  <p class="o-editor__hint"></p>
  <section class="o-editor__part" aria-live="polite">
    <p class="o-editor__part-empty">Click a part of the slide, or press Tab, to move or edit it.</p>
    <div class="o-editor__part-tools" hidden>
      <span class="o-editor__part-name"></span>
      <button data-tool="text" title="Edit its text (double-click or Enter)">Edit text</button>
      <select data-tool="style" aria-label="Box style">
        <option value="plain">Plain</option><option value="card">Card</option><option value="accent">Accent</option>
      </select>
      <button data-tool="reset" title="Let the layout place it again">Back to layout</button>
      <button data-tool="delete" title="Delete this box (Delete key)">Delete box</button>
    </div>
  </section>
  <label class="o-editor__grow">Slide text
    <textarea data-field="body" spellcheck="true"></textarea>
  </label>
  <label>Speaker notes
    <textarea data-field="notes" rows="5" spellcheck="true"></textarea>
  </label>
  <div class="o-editor__actions">
    <button data-action="box" title="A box you can place anywhere">Add text box</button>
    <select data-field="newLayout" class="o-editor__layouts" aria-label="Layout of the new slide"></select>
    <button data-action="add">Add slide</button>
    <button data-action="duplicate">Duplicate slide</button>
    <button data-action="up" title="Move this slide earlier" aria-label="Move this slide earlier">↑</button>
    <button data-action="down" title="Move this slide later" aria-label="Move this slide later">↓</button>
    <button data-action="delete" class="o-editor__danger">Delete slide</button>
  </div>
  <footer class="o-editor__foot">
    <span class="o-editor__status" role="status">Saved</span>
    <span class="o-editor__links"><a data-docs target="_blank">Writing help</a><a data-theme>Theme</a><span><kbd>Ctrl Z</kbd> undo</span></span>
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
