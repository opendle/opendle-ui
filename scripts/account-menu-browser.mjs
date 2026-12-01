/* global document */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

// A workspace menu with many entries scrolls. The keyboard must reach it.
assert.equal(process.argv.length, 2, "This check accepts no arguments.");
const root = fileURLToPath(new URL("..", import.meta.url));
const styles = await readFile(
  new URL("../styles/tokens.css", import.meta.url),
  "utf8",
);
const fixture = String.raw`
import React from "react";
import {createRoot} from "react-dom/client";
import {AccountMenu, ApplicationShell, Avatar, Icon, NavigationLink} from "./dist/index.js";
const names = Array.from({length: 30}, (_, index) => "Workspace " + (index + 1));
const sections = [
  {
    id: "workspaces",
    label: "Workspaces",
    items: names.map((name, index) => ({
      id: name,
      label: name,
      current: index === 12,
      icon: <Avatar name={name} />,
      onSelect: () => undefined,
    })),
  },
  {
    id: "docs",
    items: [
      {
        id: "documentation",
        label: "Documentation",
        icon: <Icon name="book" />,
        href: "https://example.com/docs/",
      },
    ],
  },
];
createRoot(document.getElementById("root")).render(
  <ApplicationShell brandMark={<Icon name="grid"/>} brandName="Example" navigationLabel="Main" skipLabel="Skip to content"
    workspace={<AccountMenu appearance="workspace" avatar={<Avatar name="Workspace 13"/>} name="Workspace 13" label="Switch workspace" sections={sections}/>}
    navigation={<NavigationLink href="#home" icon={<Icon name="home"/>} label="Home"/>}>
    <h1>Page</h1>
  </ApplicationShell>,
);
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
    sourcefile: "account-menu-fixture.jsx",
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
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({
      viewport: { width, height: 600 },
    });
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setContent(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Account menu check</title><style>${styles}</style></head><body><div id="root"></div></body></html>`,
    );
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.getByRole("button", { name: "Switch workspace" }).click();
    const menu = page.getByRole("menu", { name: "Workspace 13" });
    await menu.waitFor();
    const scrolls = await menu.evaluate(
      (node) => node.scrollHeight > node.clientHeight,
    );
    assert.equal(scrolls, true, `${width}: the long menu scrolls`);
    const stops = menu.locator('[role="menuitemradio"][tabindex="0"]');
    assert.equal(await stops.count(), 1, `${width}: one tab stop`);
    assert.equal(
      await stops.getAttribute("aria-checked"),
      "true",
      `${width}: the current workspace is the tab stop`,
    );
    assert.deepEqual(
      (await new AxeBuilder({ page }).include(".od-account-popup").analyze())
        .violations,
      [],
    );
    await page.keyboard.press("End");
    const docsItem = menu.getByRole("menuitem", { name: "Documentation" });
    assert.equal(
      await docsItem.evaluate((node) => node === document.activeElement),
      true,
      `${width}: End moves to the last entry`,
    );
    assert.equal(
      await docsItem.getAttribute("href"),
      "https://example.com/docs/",
      `${width}: link item keeps its href`,
    );
    assert.equal(
      await docsItem.getAttribute("target"),
      "_blank",
      `${width}: external link item opens in a new tab`,
    );
    await context.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
console.log("Account menu browser checks passed.");
