import assert from "node:assert/strict";
import test from "node:test";
import { lockMobileZoom } from "../dist/index.js";

function browser(coarse) {
  const attributes = new Map();
  const listeners = new Map();
  const root = {
    setAttribute: (name, value) => attributes.set(name, value),
    removeAttribute: (name) => attributes.delete(name),
    getAttribute: (name) => attributes.get(name) ?? null,
  };
  const document = {
    documentElement: root,
    addEventListener: (name, fn, options) => {
      const list = listeners.get(name) ?? [];
      list.push({ fn, options });
      listeners.set(name, list);
    },
    removeEventListener: (name, fn) => {
      const list = listeners.get(name) ?? [];
      listeners.set(
        name,
        list.filter((entry) => entry.fn !== fn),
      );
    },
    dispatch: (name, cancelable = true) => {
      let prevented = false;
      const event = {
        cancelable,
        preventDefault: () => {
          prevented = true;
        },
      };
      for (const entry of listeners.get(name) ?? []) {
        entry.fn(event);
      }
      return prevented;
    },
  };
  const window = {
    matchMedia: (query) => ({
      matches: query === "(any-pointer: coarse)" ? coarse : false,
    }),
  };
  globalThis.window = window;
  globalThis.document = document;
  return { root, document, listeners };
}

test("locks mobile zoom on coarse-pointer devices and cleans up", () => {
  const env = browser(true);
  const unlock = lockMobileZoom();

  assert.equal(env.root.getAttribute("data-od-zoom-lock"), "true");
  assert.equal(env.listeners.get("gesturestart")?.[0]?.options?.passive, false);
  assert.equal(
    env.listeners.get("gesturechange")?.[0]?.options?.passive,
    false,
  );
  assert.equal(env.document.dispatch("gesturestart"), true);
  assert.equal(env.document.dispatch("gesturechange"), true);
  assert.equal(env.document.dispatch("gesturestart", false), false);

  unlock();
  assert.equal(env.root.getAttribute("data-od-zoom-lock"), null);
  assert.equal(env.document.dispatch("gesturestart"), false);
  assert.equal(env.document.dispatch("gesturechange"), false);
});

test("leaves gesture zoom alone on fine-pointer-only devices", () => {
  const env = browser(false);
  const unlock = lockMobileZoom();

  assert.equal(env.root.getAttribute("data-od-zoom-lock"), "true");
  assert.equal(env.document.dispatch("gesturestart"), false);
  assert.equal(env.document.dispatch("gesturechange"), false);

  unlock();
});
