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
const columns = window.QS_COLUMNS === true;
function Fixture() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searched, setSearched] = useState(null);
  const [log, setLog] = useState([]);
  const toggle = useCallback(() => setOpen((value) => !value), []);
  useQuickSwitcherShortcut(toggle);
  const sections = searched === null
    ? [{id: "recent", label: "Recent", items: recent}]
    : searched === "none" ? []
    : searched.endsWith("pier") ? [{id: "projects", label: "Projects", items: [], emptyLabel: "No projects"}, {id: "assets", label: "Assets", items: places}]
    : [{id: "projects", label: "Projects", items: found}, {id: "assets", label: "Assets", items: places}];
  return <main>
    <h1>Page</h1><input aria-label="Notes"/>
    <output aria-label="Log">{JSON.stringify(log)}</output>
    <QuickSwitcher open={open} label="Search projects and assets" query={query}
      layout={columns ? "columns" : "list"} searchDelay={columns ? 400 : undefined}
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
const openPage = async (width, columns) => {
  const context = await browser.newContext({
    viewport: { width, height: 800 },
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setContent(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Quick switcher check</title><style>${styles.join("\n")}</style><script>window.QS_COLUMNS = ${String(columns)};</script></head><body><div id="root"></div></body></html>`,
  );
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  return { context, page };
};
const activeName = (page) =>
  page.evaluate(() => {
    const active = document.activeElement;
    return active?.getAttribute("aria-label") ?? active?.textContent ?? "";
  });
try {
  for (const width of [1440, 390]) {
    const { context, page } = await openPage(width, false);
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
    // Only a narrow screen, with no Escape key, shows a close button.
    assert.equal(
      await dialog.getByRole("button", { name: "Close search" }).count(),
      width > 900 ? 0 : 1,
      `${width}: close button`,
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
    // Axe reads the final colours after the open animation.
    await dialog.evaluate((node) =>
      Promise.all(
        node.getAnimations({ subtree: true }).map((item) => item.finished),
      ),
    );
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

    if (width < 900) {
      await page.keyboard.press("Control+k");
      await dialog.getByRole("button", { name: "Close search" }).click();
      await dialog.waitFor({ state: "hidden" });
      await page.evaluate(() => {
        document.querySelector("[aria-label=Notes]")?.focus();
      });
    }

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
      JSON.stringify(
        width > 900
          ? ["search:Har", "open:p2", "close"]
          : ["search:Har", "open:p2", "close", "close"],
      ),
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

  // Columns: the sections are side by side on a wide screen and stack on a
  // narrow one. A pause in typing starts the search.
  for (const width of [1440, 390]) {
    const { context, page } = await openPage(width, true);
    const log = page.getByLabel("Log");
    const press = async (key, name) => {
      await page.keyboard.press(key);
      assert.match(await activeName(page), name, `${width}: ${key}`);
    };
    await page.getByRole("textbox", { name: "Notes" }).focus();
    await page.keyboard.press("Control+k");
    const dialog = page.getByRole("dialog", {
      name: "Search projects and assets",
    });
    await dialog.waitFor();
    await page.keyboard.type("Har");
    assert.equal(await log.textContent(), "[]", "no search while typing");
    await dialog.getByRole("link", { name: /Harvest/ }).waitFor();
    assert.equal(await log.textContent(), JSON.stringify(["search:Har"]));
    const input = /^Search projects and assets$/;
    const [projects, assets] = await Promise.all(
      [/Harbour ?Short/, /Harbour pier/].map((name) =>
        dialog.getByRole("link", { name }).boundingBox(),
      ),
    );
    if (width > 900) {
      assert.ok(assets.x > projects.x + projects.width, "assets on the right");
      assert.equal(Math.round(assets.y), Math.round(projects.y), "same row");
      await press("ArrowDown", /Harbour ?Short/);
      await press("ArrowRight", /Harbour pier/);
      await press("ArrowRight", /Harbour pier/);
      await press("ArrowDown", input);
      await press("ArrowDown", /Harbour ?Short/);
      await press("ArrowDown", /Harvest/);
      await press("ArrowRight", /Harbour pier/);
      await press("ArrowLeft", /Harbour ?Short/);
      await press("ArrowUp", input);
      await press("ArrowUp", /Harvest/);
    } else {
      assert.ok(assets.y > projects.y, "assets below on a phone");
      await press("ArrowDown", /Harbour ?Short/);
      await press("ArrowDown", /Harvest/);
      await press("ArrowDown", /Harbour pier/);
      await press("ArrowRight", /Harbour pier/);
      await press("ArrowUp", /Harvest/);
    }
    // An empty column shows its label. The same words do not search again.
    await page.keyboard.type("pier");
    await dialog.getByText("No projects").waitFor();
    await dialog.getByRole("link", { name: /Harbour pier/ }).waitFor();
    assert.match(await activeName(page), input, "focus stays in input");
    assert.equal(await dialog.getByRole("searchbox").inputValue(), "Harpier");
    await page.keyboard.press("Backspace");
    await page.keyboard.type("r");
    await page.waitForTimeout(700);
    assert.equal(
      await log.textContent(),
      JSON.stringify(["search:Har", "search:Harpier"]),
    );
    await context.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
console.log("Quick switcher browser checks passed.");
