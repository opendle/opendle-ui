import assert from "node:assert/strict";
import test from "node:test";
import {
  holdAppUpdate,
  loadUpdatedPage,
  watchAppUpdate,
} from "../dist/index.js";

function pageOf(files) {
  const elements = files.map((file) => ({
    getAttribute: (name) =>
      name === (file.endsWith(".css") ? "href" : "src") ? file : null,
  }));
  return {
    querySelectorAll: () => elements,
    querySelector: () =>
      elements.find((element) => element.getAttribute("src")) ?? null,
  };
}

test("a new build loads at a page change, after all holds end", async () => {
  const loads = [];
  const listeners = new Map();
  let served = ["/assets/index-old.js", "/assets/index-old.css"];
  let ok = true;
  globalThis.window = {
    setInterval: () => 1,
    clearInterval: () => undefined,
    location: {
      assign: (path) => loads.push(path),
      reload: () => loads.push("reload"),
    },
  };
  globalThis.document = {
    ...pageOf([...served, "/assets/lazy-page.css"]),
    visibilityState: "visible",
    addEventListener: (name, listener) => listeners.set(name, listener),
    removeEventListener: (name) => listeners.delete(name),
  };
  globalThis.DOMParser = class {
    parseFromString() {
      return pageOf(served);
    }
  };
  globalThis.fetch = async () => ({ ok, text: async () => "" });
  const check = async () => {
    listeners.get("visibilitychange")();
    await new Promise((resolve) => setImmediate(resolve));
  };

  const stop = watchAppUpdate();
  await check();
  assert.equal(loadUpdatedPage("/next"), false, "the build is current");

  served = [];
  await check();
  assert.equal(loadUpdatedPage("/next"), false, "a page without a build");

  served = ["/assets/index-old.js", "/assets/index-new.css"];
  ok = false;
  await check();
  assert.equal(loadUpdatedPage("/next"), false, "an error answer");

  ok = true;
  await check();
  assert.deepEqual(loads, [], "nothing loads without a page change");

  const endSave = holdAppUpdate();
  const endMusic = holdAppUpdate();
  endSave();
  endSave();
  assert.equal(loadUpdatedPage("/next"), false, "one hold is left");
  endMusic();
  assert.equal(loadUpdatedPage("/next"), true);
  assert.equal(loadUpdatedPage(), true);
  assert.deepEqual(loads, ["/next", "reload"]);

  stop();
  assert.equal(listeners.size, 0);
});
