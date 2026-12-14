/* global document, window */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

assert.equal(process.argv.length, 2, "This check accepts no arguments.");
const root = fileURLToPath(new URL("..", import.meta.url));
const styles = await Promise.all(
  ["tokens.css", "provider-sign-in.css"].map((name) =>
    readFile(new URL(`../styles/${name}`, import.meta.url), "utf8"),
  ),
);
const fixture = String.raw`
import React from "react";
import {createRoot} from "react-dom/client";
import {SessionPage, SignInCard, ProviderSignInButton} from "./dist/index.js";
window.navigations = 0;
// Record if the link stopped each click, then keep the test page open.
window.stopped = [];
window.addEventListener("click", (event) => {
  window.stopped.push(event.defaultPrevented);
  event.preventDefault();
});
createRoot(document.getElementById("root")).render(
  <SessionPage artwork={window.withArtwork ? <span>Artwork</span> : undefined}>
    <SignInCard title="Sign in" actionLabel="Sign in with a passkey"
      pendingLabel="Waiting" onSignIn={() => Promise.resolve()}
      errorMessage={() => null}
      otherActions={<ProviderSignInButton provider="google" href="/start"
        onNavigate={() => { window.navigations++; }}>Continue with Google</ProviderSignInButton>}/>
  </SessionPage>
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
    sourcefile: "provider-sign-in-fixture.jsx",
  },
  write: false,
});
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Provider sign-in</title><style>${styles.join("\n")}</style></head><body><div id="root"></div><script>${bundle.outputFiles[0].text}</script></body></html>`;
const address = "http://sign-in.test/";

const browser = await chromium.launch({ headless: true });
try {
  for (const { colorScheme, width, withArtwork } of [
    { colorScheme: "light", width: 375, withArtwork: false },
    { colorScheme: "dark", width: 1280, withArtwork: true },
  ]) {
    const context = await browser.newContext({
      colorScheme,
      viewport: { width, height: 812 },
    });
    await context.addInitScript((value) => {
      window.withArtwork = value;
    }, withArtwork);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route(address, (route) =>
      route.fulfill({ contentType: "text/html", body: html }),
    );
    await page.goto(address);
    const link = page.getByRole("link", { name: "Continue with Google" });
    await link.waitFor();
    const passkey = page.getByRole("button", {
      name: "Sign in with a passkey",
    });
    const [linkBox, passkeyBox] = await Promise.all([
      link.boundingBox(),
      passkey.boundingBox(),
    ]);
    if (withArtwork) assert.equal(linkBox.width, passkeyBox.width);
    assert.equal(linkBox.height, passkeyBox.height);
    const mark = page.locator(".od-provider-sign-in-mark");
    assert.deepEqual(
      await mark.evaluate((node) => [
        node.getBoundingClientRect().width,
        node.getBoundingClientRect().height,
      ]),
      [18, 18],
    );
    assert.deepEqual((await new AxeBuilder({ page }).analyze()).violations, []);

    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    assert.equal(
      await link.evaluate((node) => node === document.activeElement),
      true,
    );
    assert.notEqual(
      await link.evaluate((node) => getComputedStyle(node).outlineStyle),
      "none",
    );
    await link.evaluate((node) => {
      node.click();
      node.click();
    });
    await page.locator('.od-provider-sign-in[aria-busy="true"]').waitFor();
    assert.equal(await link.getAttribute("aria-disabled"), "true");
    assert.equal(
      await page.locator(".od-provider-sign-in .od-loading-ring").count(),
      1,
    );
    assert.equal(await mark.count(), 0);
    assert.equal(await page.evaluate(() => window.navigations), 1);
    assert.deepEqual(await page.evaluate(() => window.stopped), [false, true]);

    // A return from the back-forward cache makes the link usable again.
    await page.evaluate(() => {
      window.dispatchEvent(
        new PageTransitionEvent("pageshow", { persisted: true }),
      );
    });
    await page.locator(".od-provider-sign-in:not([aria-busy])").waitFor();
    assert.equal(await mark.count(), 1);
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log(
    "Provider sign-in link, pending state, and accessibility checks passed.",
  );
} finally {
  await browser.close();
}
