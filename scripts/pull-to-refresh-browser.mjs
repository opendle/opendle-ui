/* global document, window */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

assert.equal(process.argv.length, 2, "This check accepts no arguments.");
const root = fileURLToPath(new URL("..", import.meta.url));
const styles = await Promise.all(
  ["tokens.css", "pull-to-refresh.css"].map((name) =>
    readFile(new URL(`../styles/${name}`, import.meta.url), "utf8"),
  ),
);
const fixture = String.raw`
import React from "react";
import {createRoot} from "react-dom/client";
import {PullToRefresh} from "./dist/index.js";
createRoot(document.getElementById("root")).render(<>
  <PullToRefresh/>
  <textarea aria-label="Note"></textarea>
  <div style={{height: "3000px"}}>Page</div>
</>);
`;
const bundle = await build({
  bundle: true,
  format: "iife",
  jsx: "automatic",
  logLevel: "silent",
  stdin: {
    contents: fixture,
    loader: "jsx",
    resolveDir: root,
    sourcefile: "pull-to-refresh-fixture.jsx",
  },
  write: false,
});
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pull check</title><style>${styles.join("\n")}</style></head><body><div id="root"></div><script>${bundle.outputFiles[0].text}</script></body></html>`;
const address = "http://pull.test/";

const browser = await chromium.launch({
  headless: true,
  ...(existsSync("/usr/bin/google-chrome")
    ? { executablePath: "/usr/bin/google-chrome" }
    : {}),
});
const errors = [];

async function open(installed) {
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 800 },
  });
  // Chromium does not emulate the display mode of an installed app.
  if (installed) {
    await context.addInitScript(() => {
      const original = window.matchMedia.bind(window);
      window.matchMedia = (query) => {
        const list = original(query);
        if (query.includes("display-mode: standalone")) {
          Object.defineProperty(list, "matches", { value: true });
        }
        return list;
      };
    });
  }
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  let loads = 0;
  await page.route(address, (route) => {
    loads += 1;
    return route.fulfill({ contentType: "text/html", body: html });
  });
  const session = await context.newCDPSession(page);
  await page.goto(address);
  await page.getByText("Page").waitFor();
  const touch = (type, points) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map(([x, y]) => ({ x, y })),
    });
  /** Drags one finger down from (x, from) to (x, to) in small steps. */
  async function pull(x, from, to, { release = true } = {}) {
    await touch("touchStart", [[x, from]]);
    for (let y = from + 10; y <= to; y += 10)
      await touch("touchMove", [[x, y]]);
    if (release) await touch("touchEnd", []);
  }
  return { context, page, pull, touch, loads: () => loads };
}

try {
  // An installed app reloads after a long pull at the top of the page.
  {
    const { context, page, pull, touch, loads } = await open(true);
    const mark = page.locator(".od-pull-refresh");
    assert.equal(await mark.getAttribute("data-phase"), "idle");

    await pull(200, 120, 180);
    assert.equal(await mark.getAttribute("data-phase"), "idle", "short pull");
    assert.equal(loads(), 1, "a short pull does not reload");

    await pull(200, 60, 320, { release: false });
    assert.equal(await mark.getAttribute("data-phase"), "ready");
    const box = await mark.boundingBox();
    assert.ok(box.y > 0, "the mark comes into view");
    assert.equal(
      await page.evaluate(() => window.scrollY),
      0,
      "the page stays at its top",
    );
    await page.evaluate(() => {
      window.notReloaded = true;
    });
    await Promise.all([page.waitForEvent("load"), touch("touchEnd", [])]);
    assert.equal(loads(), 2, "a long pull reloads the page");
    assert.equal(await page.evaluate(() => window.notReloaded), undefined);

    // A pull does not start in an editable field.
    const note = page.getByRole("textbox", { name: "Note" });
    const field = await note.boundingBox();
    await pull(field.x + 10, field.y + 5, field.y + 300);
    assert.equal(loads(), 2, "a pull from a field does not reload");

    // A pull does not start when the page is not at its top.
    await page.evaluate(() => window.scrollTo(0, 400));
    await pull(200, 200, 500);
    assert.equal(loads(), 2, "a pull in a scrolled page does not reload");
    await context.close();
  }
  // A browser tab has its own reload control.
  {
    const { context, page, pull, loads } = await open(false);
    assert.equal(await page.locator(".od-pull-refresh").count(), 0);
    await pull(200, 120, 420);
    assert.equal(loads(), 1, "a browser tab does not reload");
    await context.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
console.log("PullToRefresh browser checks passed.");
