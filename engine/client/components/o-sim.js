/**
 * <o-sim>: a live simulation with sliders for its parameters.
 *
 *   <o-sim name="pendulum" params="damping=0.2" controls="right"></o-sim>
 *
 * `name` loads components/sims/<name>.js, which exports:
 *   meta      { title, description }
 *   params    [{ key, label, min, max, step, value, unit }]
 *   init(p)                      -> state
 *   step(state, p, dt)           advance the state by dt seconds
 *   draw(ctx, state, p, view)    view = { width, height, colors }
 *   readouts(state, p)           optional: [{ label, value }]
 * See components/sims/README.md for a template.
 *
 * The simulation only runs while its slide is on screen.
 */
import { themeColors } from "./theme-colors.js";

const FIXED_DT = 1 / 240;
const MAX_FRAME_SECONDS = 0.1;

function parseOverrides(text) {
  return Object.fromEntries(
    (text ?? "")
      .split(",")
      .map((pair) => pair.split("=").map((part) => part.trim()))
      .filter(([key, value]) => key && value !== undefined)
      .map(([key, value]) => [key, Number(value)]),
  );
}

function sliderHtml(param, value) {
  return `<label class="o-sim__param">
    <span class="o-sim__name">${param.label}</span>
    <input type="range" data-key="${param.key}" min="${param.min}" max="${param.max}" step="${param.step}" value="${value}">
    <output>${value}${param.unit ? ` ${param.unit}` : ""}</output>
  </label>`;
}

class OSim extends HTMLElement {
  async connectedCallback() {
    const name = this.getAttribute("name");
    try {
      this.model = await import(new URL(`components/sims/${name}.js`, document.baseURI).href);
    } catch (error) {
      this.innerHTML = `<div class="o-error">Simulation "${name}": ${error.message}</div>`;
      return;
    }
    const overrides = parseOverrides(this.getAttribute("params"));
    this.values = Object.fromEntries(
      this.model.params.map((p) => [p.key, overrides[p.key] ?? p.value]),
    );
    this.build();
    this.reset();
    this.running = this.getAttribute("autoplay") !== "false";
    this.last = null;
    this.frame = requestAnimationFrame((t) => this.tick(t));
  }

  disconnectedCallback() {
    cancelAnimationFrame(this.frame);
  }

  build() {
    const controls = this.getAttribute("controls") ?? "right";
    this.dataset.controls = controls;
    const sliders = this.model.params.map((p) => sliderHtml(p, this.values[p.key])).join("");
    this.innerHTML = `<canvas class="o-sim__canvas"></canvas>
      <div class="o-sim__panel" ${controls === "none" ? "hidden" : ""}>
        ${sliders}
        <div class="o-sim__readouts"></div>
        <div class="o-sim__buttons"><button data-action="play">Pause</button><button data-action="reset">Reset</button></div>
      </div>`;
    this.canvas = this.querySelector("canvas");
    this.readoutBox = this.querySelector(".o-sim__readouts");
    this.addEventListener("input", (event) => this.onSlider(event));
    this.addEventListener("click", (event) => this.onButton(event));
    // Keep arrow keys on a slider from changing slides.
    this.addEventListener("keydown", (event) => event.stopPropagation());
  }

  onSlider(event) {
    const key = event.target.dataset?.key;
    if (!key) {
      return;
    }
    const param = this.model.params.find((p) => p.key === key);
    this.values[key] = Number(event.target.value);
    event.target.nextElementSibling.textContent = `${event.target.value}${param.unit ? ` ${param.unit}` : ""}`;
    if (param.resets) {
      this.reset();
    }
  }

  onButton(event) {
    const action = event.target.dataset?.action;
    if (action === "reset") {
      this.reset();
    }
    if (action === "play") {
      this.running = !this.running;
      event.target.textContent = this.running ? "Pause" : "Play";
    }
  }

  reset() {
    this.state = this.model.init(this.values);
    this.draw();
  }

  isOnScreen() {
    const slide = this.closest("section");
    return !slide || slide.classList.contains("present");
  }

  tick(time) {
    this.frame = requestAnimationFrame((t) => this.tick(t));
    const elapsed = this.last === null ? 0 : Math.min((time - this.last) / 1000, MAX_FRAME_SECONDS);
    this.last = time;
    if (!this.isOnScreen()) {
      return;
    }
    if (this.running) {
      this.accumulator = (this.accumulator ?? 0) + elapsed;
      while (this.accumulator >= FIXED_DT) {
        this.model.step(this.state, this.values, FIXED_DT);
        this.accumulator -= FIXED_DT;
      }
    }
    this.draw();
  }

  draw() {
    const { canvas } = this;
    const scale = (window.Reveal?.getScale?.() ?? 1) * window.devicePixelRatio;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) {
      return;
    }
    if (canvas.width !== Math.round(width * scale)) {
      canvas.width = Math.round(width * scale);
    }
    if (canvas.height !== Math.round(height * scale)) {
      canvas.height = Math.round(height * scale);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, width, height);
    this.model.draw(ctx, this.state, this.values, { width, height, colors: themeColors() });
    this.drawReadouts();
  }

  drawReadouts() {
    if (!this.model.readouts) {
      return;
    }
    this.readoutBox.innerHTML = this.model
      .readouts(this.state, this.values)
      .map(({ label, value }) => `<div><span>${label}</span><b>${value}</b></div>`)
      .join("");
  }
}

customElements.define("o-sim", OSim);
