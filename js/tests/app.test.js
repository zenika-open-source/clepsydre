import { describe, it } from "node:test";
import assert from "node:assert";

function createElement() {
  return {
    style: {},
    classList: {
      value: "",
      add() {},
      remove() {},
    },
    listeners: {},
    addEventListener(type, callback) {
      this.listeners[type] = callback;
    },
    setAttribute() {},
    textContent: "",
    innerHTML: "",
    title: "",
  };
}

describe('restart button', () => {
  it('Should replace the pause button at zero and reset without starting', async () => {
    const timer = createElement();
    const startBtn = createElement();
    const background = createElement();
    const submitBtn = createElement();
    const settingsForm = {
      durationMinutes: { value: 10 },
      durationSeconds: { value: 0 },
      "color-scheme": { value: "zenika-colors" },
      "show-timer": { checked: true },
      threshold1: { value: 80 },
      threshold2: { value: 90 },
      threshold3: { value: 95 },
      "play-sound": { checked: false },
      overtime: { checked: true },
      orientation: { value: "upward" },
    };
    const elements = {
      timer,
      "start-pause": startBtn,
      expandingDiv: background,
      settingsForm,
      settingsModal: { showModal() {}, close() {} },
      closeSettings: createElement(),
      resetBtn: createElement(),
      submitBtn,
      showSettings: createElement(),
    };

    globalThis.document = {
      getElementById: (id) => elements[id],
      documentElement: { className: "" },
      addEventListener() {},
    };
    globalThis.window = { innerHeight: 100, innerWidth: 200 };
    globalThis.location = { search: "" };
    globalThis.Audio = class {
      constructor() {
        this.currentTime = 0;
      }

      play() {
        return Promise.resolve();
      }
    };

    let nextFrame = null;
    let frameCount = 0;
    globalThis.requestAnimationFrame = (callback) => {
      nextFrame = callback;
      frameCount += 1;
      return frameCount;
    };
    globalThis.cancelAnimationFrame = () => {
      nextFrame = null;
    };

    const { init } = await import("../app.mjs");
    init();

    // Keep the animation running after zero to cover the overtime case.
    settingsForm.overtime.checked = true;
    submitBtn.listeners.click();

    const clickStartPause = startBtn.listeners.click;

    assert.equal(startBtn.innerHTML, "▶️");
    assert.equal(startBtn.title, "start");

    clickStartPause();
    assert.equal(startBtn.innerHTML, "⏸️");
    assert.equal(startBtn.title, "pause");

    // Move the animation past the end of the timer.
    nextFrame(1e12);
    assert.equal(startBtn.innerHTML, "🔄");
    assert.equal(startBtn.title, "restart");

    const frameCountAtEnd = frameCount;
    clickStartPause();

    assert.equal(startBtn.innerHTML, "▶️");
    assert.equal(startBtn.title, "start");
    assert.equal(timer.textContent, "10:00");
    assert.equal(background.style.height, "0px");
    assert.equal(background.style.width, "0px");
    assert.equal(frameCount, frameCountAtEnd);
  });
});
