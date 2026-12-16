/**
 * Let the theme picker restyle this page live. The picker posts the theme's
 * CSS and the font stylesheets it needs; nothing is saved until "Save".
 */
const MESSAGE_TYPE = "orrery-theme";

function ensureFontLinks(hrefs) {
  for (const href of hrefs) {
    if (document.querySelector(`link[href="${href}"]`)) {
      continue;
    }
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    document.head.append(link);
  }
}

export function listenForThemePreview() {
  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin || event.data?.type !== MESSAGE_TYPE) {
      return;
    }
    const { css, fonts, mode } = event.data;
    ensureFontLinks(fonts);
    document.getElementById("o-theme").textContent = css;
    document.documentElement.dataset.mode = mode;
    // Charts and simulations read colors when they draw.
    document.dispatchEvent(new CustomEvent("orrery:theme"));
  });
}
