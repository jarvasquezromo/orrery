/**
 * Open a deck in headless Chrome for the tools that need a real browser:
 * check, shot and pdf. Uses the Chrome installed on the machine; set
 * ORRERY_CHROME to a browser executable to use another one.
 */
import { chromium } from "playwright-core";
import { startServer } from "../server/server.js";

export const VIEWPORT = { width: 1920, height: 1080 };
const READY_TIMEOUT_MS = 20_000;
const SETTLE_MS = 400;

async function launch() {
  const executablePath = process.env.ORRERY_CHROME;
  try {
    return await chromium.launch(executablePath ? { executablePath } : { channel: "chrome" });
  } catch (error) {
    throw new Error(
      `Could not start Chrome (${error.message.split("\n")[0]}). ` +
        "Install Google Chrome, or set ORRERY_CHROME to a Chromium-based browser.",
      { cause: error },
    );
  }
}

/**
 * Start a private server on a free port, open the deck, and wait until ready.
 * @param {string} deck
 * @param {{ query?: string, mode?: "dev" | "static" }} options
 */
export async function openDeck(deck, { query = "" } = {}) {
  const server = await startServer({ port: 0 });
  const browser = await launch();
  const page = await browser.newPage({ viewport: VIEWPORT });
  const failures = [];
  page.on("response", (response) => {
    if (response.status() >= 400) {
      failures.push(`${response.status()} ${response.url()}`);
    }
  });
  page.on("pageerror", (error) => failures.push(`script error: ${error.message}`));
  await page.goto(`${server.url}/deck/${deck}/${query}`);
  await page.waitForSelector("html[data-ready=true]", { timeout: READY_TIMEOUT_MS });
  await page.evaluate(() => {
    // Pictures and checks must not catch a slide mid-transition.
    window.Reveal.configure({ transition: "none", backgroundTransition: "none" });
    return document.fonts.ready;
  });
  const close = async () => {
    await browser.close();
    server.close();
  };
  return { page, failures, close, url: server.url };
}

/**
 * Show slide `index` (0-based) with all its steps revealed, and let charts draw.
 * @param {import("playwright-core").Page} page
 * @param {number} index
 */
export async function showSlide(page, index) {
  await page.evaluate((i) => {
    window.Reveal.slide(i, 0, Number.MAX_SAFE_INTEGER);
  }, index);
  await page.waitForTimeout(SETTLE_MS);
}

/**
 * Number of top-level slides.
 * @param {import("playwright-core").Page} page
 */
export function slideCount(page) {
  return page.evaluate(() => window.Reveal.getTotalSlides());
}
