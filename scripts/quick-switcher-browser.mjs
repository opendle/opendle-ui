/* global document */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

assert.equal(process.argv.length, 2, "This check accepts no arguments.");
const root = fileURLToPath(new URL("..", import.meta.url));
const styles = await Promise.all(
  ["tokens.css", "no-results.css", "quick-switcher.css"].map((name) =>
    readFile(new URL(`../styles/${name}`, import.meta.url), "utf8"),
  ),
);
const fixture = String.raw`
import React, {useCallback, useState} from "react";
import {createRoot} from "react-dom/client";
import {NoResults, QuickSwitcher, useQuickSwitcherShortcut} from "./dist/index.js";
const recent = [{id: "r1", label: "Night Drive", description: "Music video", meta: "Project", href: "#r1", imageUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E"}];
const found = [
  {id: "p1", label: "Harbour", description: "Short film", href: "#p1", imageUrl: "/missing.png"},
  {id: "p2", label: "Harvest", description: "Music video", href: "#p2"},
];
const places = [{id: "a1", label: "Harbour pier", description: "Place", href: "#a1"}];
function Fixture() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searched, setSearched] = useState(null);
  const [log, setLog] = useState([]);
  const toggle = useCallback(() => setOpen((value) => !value), []);
  useQuickSwitcherShortcut(toggle);
  const sections = searched === null
    ? [{id: "recent", label: "Recent", items: recent}]
    : searched === "none" ? [] : [{id: "projects", label: "Projects", items: found}, {id: "assets", label: "Assets", items: places}];
  return <main>
    <h1>Page</h1><input aria-label="Notes"/>
    <output aria-label="Log">{JSON.stringify(log)}</output>
    <QuickSwitcher open={open} label="Search projects and assets" query={query}
      onQueryChange={setQuery}
      onSearch={(value) => { setLog((list) => [...list, "search:" + value]); setSearched(value || null); }}
      sections={sections}
      empty={searched === "none" ? <NoResults headingLevel="h3" title="No results"/> : undefined}
      onSelect={(item, event) => { event.preventDefault(); setLog((list) => [...list, "open:" + item.id]); setOpen(false); }}
      onClose={() => { setLog((list) => [...list, "close"]); setOpen(false); }}/>
  </main>;
}
createRoot(document.getElementById("root")).render(<Fixture/>);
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
    sourcefile: "quick-switcher-fixture.jsx",
  },
  write: false,
});
const browser = await chromium.launch({
  headless: true,
  ...(existsSync("/usr/bin/google-chrome")
    ? { executablePath: "/usr/bin/google-chrome" }
    : {}),
});
const errors = [];
const activeName = (page) =>
  page.evaluate(() => {
    const active = document.activeElement;
    return active?.getAttribute("aria-label") ?? active?.textContent ?? "";
  });
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({
      viewport: { width, height: 800 },
    });
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setContent(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Quick switcher check</title><style>${styles.join("\n")}</style></head><body><div id="root"></div></body></html>`,
    );
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const log = page.getByLabel("Log");
    const notes = page.getByRole("textbox", { name: "Notes" });
    await notes.focus();

    // The shortcut opens the dialog in a text field too, with the input focused.
    await page.keyboard.press("Control+k");
    const dialog = page.getByRole("dialog", {
      name: "Search projects and assets",
    });
    await dialog.waitFor();
    const input = dialog.getByRole("searchbox");
    assert.equal(await activeName(page), "Search projects and assets");
    const box = await dialog.boundingBox();
    assert.ok(box.x >= 0 && box.x + box.width <= width, `${width}: in view`);
    assert.ok(
      Math.abs(box.x + box.width / 2 - width / 2) <= 1,
      `${width}: centred`,
    );
    assert.equal(
      await dialog.getByRole("button").count(),
      0,
      "no close button",
    );

    // The recent items show before a search. The arrows loop.
    await dialog.getByRole("link", { name: /Night Drive/ }).waitFor();
    await page.keyboard.press("ArrowDown");
    assert.match(await activeName(page), /Night Drive/);
    await page.keyboard.press("ArrowDown");
    assert.equal(await activeName(page), "Search projects and assets");
    await page.keyboard.press("ArrowUp");
    assert.match(await activeName(page), /Night Drive/);

    // Typing on a result goes back to the input.
    await page.keyboard.type("Har");
    assert.equal(await activeName(page), "Search projects and assets");
    assert.equal(await input.inputValue(), "Har");
    assert.equal(await log.textContent(), "[]", "typing does not search");

    // Enter searches and keeps the focus in the input.
    await page.keyboard.press("Enter");
    await dialog.getByRole("link", { name: /Harvest/ }).waitFor();
    assert.equal(await activeName(page), "Search projects and assets");
    assert.deepEqual(await dialog.getByRole("heading").allTextContents(), [
      "Search projects and assets",
      "Projects",
      "Assets",
    ]);
    assert.deepEqual(
      (await new AxeBuilder({ page }).include(".od-quick-switcher").analyze())
        .violations,
      [],
    );
    // A missing picture shows the first letter.
    await dialog
      .locator("span.od-quick-switcher-picture", { hasText: "H" })
      .first()
      .waitFor();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    assert.match(await activeName(page), /Harbour pier/);
    await page.keyboard.press("ArrowUp");
    assert.match(await activeName(page), /Harvest/);
    await page.keyboard.press("Enter");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(
      await log.textContent(),
      JSON.stringify(["search:Har", "open:p2"]),
    );

    // Escape closes the dialog and returns the focus.
    await page.keyboard.press("Control+k");
    await dialog.waitFor();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await page.waitForFunction(
      () => document.activeElement?.getAttribute("aria-label") === "Notes",
    );
    assert.equal(
      await log.textContent(),
      JSON.stringify(["search:Har", "open:p2", "close"]),
    );

    // The shortcut toggles. An empty result shows the empty state.
    await page.keyboard.press("Control+k");
    await dialog.waitFor();
    await input.fill("none");
    await page.keyboard.press("Enter");
    await dialog.getByRole("heading", { name: "No results" }).waitFor();
    await page.keyboard.press("ArrowDown");
    assert.equal(await activeName(page), "Search projects and assets");
    await page.keyboard.press("Meta+k");
    await dialog.waitFor({ state: "hidden" });
    await context.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
console.log("Quick switcher browser checks passed.");
