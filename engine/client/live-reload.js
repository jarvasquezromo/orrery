/**
 * Reload the page when a file changes on disk (an AI or another editor
 * saved it). Changes this browser made itself are skipped: the editor
 * already updated the slide in place. reveal.js keeps the position in the
 * URL hash, so a reload returns to the same slide.
 */
export function startLiveReload(clientId) {
  const events = new EventSource("events");
  events.onmessage = (event) => {
    const { origin } = JSON.parse(event.data);
    if (origin && origin === clientId) {
      return;
    }
    window.location.reload();
  };
}
