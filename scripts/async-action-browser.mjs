import { strict as assert } from "node:assert";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

assert.equal(process.argv.length, 2, "This check accepts no arguments.");
const root = fileURLToPath(new URL("..", import.meta.url));
const fixture = `
import React, { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { FormDialog, useAsyncAction } from "./dist/index.js";

const messageOf = (error) =>
  error instanceof Error ? (error.message === "silent" ? null : error.message) : "Unknown";

function App() {
  const [hostErrors, setHostErrors] = useState([]);
  const [lastResult, setLastResult] = useState("");
  const inline = useAsyncAction(messageOf);
  const hosted = useAsyncAction(messageOf, (msg) => setHostErrors((list) => [...list, msg]));
  const deferred = useRef(null);

  const [open, setOpen] = useState(false);
  const [shouldFail, setShouldFail] = useState(true);

  return (
    <main>
      <output id="inline-pending">{String(inline.pending)}</output>
      <output id="inline-failure">{inline.failure ?? "none"}</output>
      <output id="hosted-failure">{hosted.failure ?? "none"}</output>
      <output id="hosted-errors">{hostErrors.join("|")}</output>
      <output id="last-result">{lastResult}</output>

      <button
        type="button"
        onClick={() => {
          void inline
            .run(
              () =>
                new Promise((resolve) => {
                  deferred.current = () => resolve("ok-value");
                }),
            )
            .then((ok) => setLastResult(String(ok)));
        }}
      >
        Start inline
      </button>
      <button type="button" onClick={() => deferred.current?.()}>
        Finish inline
      </button>
      <button
        type="button"
        onClick={() => {
          void inline
            .run(async () => {
              throw new Error("Inline boom");
            })
            .then((ok) => setLastResult(String(ok)));
        }}
      >
        Fail inline
      </button>
      <button type="button" onClick={inline.reset}>
        Reset inline
      </button>
      <button
        type="button"
        onClick={() => {
          void hosted
            .run(async () => {
              throw new Error("Hosted boom");
            })
            .then((ok) => setLastResult(String(ok)));
        }}
      >
        Fail hosted
      </button>
      <button
        type="button"
        onClick={() => {
          void hosted
            .run(async () => {
              throw new Error("silent");
            })
            .then((ok) => setLastResult(String(ok)));
        }}
      >
        Silent hosted
      </button>

      <button type="button" onClick={() => setOpen(true)}>
        Open form
      </button>
      <FormDialog
        open={open}
        title="Reject item"
        size="wide"
        submitLabel="Reject"
        submitVariant="danger"
        onClose={() => setOpen(false)}
        errorMessage={messageOf}
        onSubmit={() =>
          new Promise((resolve, reject) => {
            window.finishDialog = () => {
              if (shouldFail) {
                setShouldFail(false);
                reject(new Error("Reject failed"));
              } else {
                resolve();
              }
            };
          })
        }
      >
        <input aria-label="Reason" data-dialog-initial-focus="" />
      </FormDialog>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
`;

const bundled = await build({
  stdin: { contents: fixture, loader: "jsx", resolveDir: root },
  bundle: true,
  write: false,
  format: "iife",
});
const directory = mkdtempSync(join(tmpdir(), "opendle-async-action-"));
const pagePath = join(directory, "index.html");
writeFileSync(
  pagePath,
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Async action</title><link rel="stylesheet" href="${pathToFileURL(join(root, "styles/index.css")).href}"></head><body><div id="root"></div><script>${bundled.outputFiles[0].text.replaceAll("</script", "<\\/script")}</script></body></html>`,
);
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(pathToFileURL(pagePath).href);

  // Initial state
  assert.equal(await page.locator("#inline-pending").textContent(), "false");
  assert.equal(await page.locator("#inline-failure").textContent(), "none");

  // Pending -> resolve true (non-void promise value)
  await page.getByRole("button", { name: "Start inline" }).click();
  await page.waitForFunction(
    () => document.getElementById("inline-pending")?.textContent === "true",
  );
  await page.getByRole("button", { name: "Finish inline" }).click();
  await page.waitForFunction(
    () =>
      document.getElementById("inline-pending")?.textContent === "false" &&
      document.getElementById("last-result")?.textContent === "true",
  );
  assert.equal(await page.locator("#inline-failure").textContent(), "none");

  // Failure without onError sets failure and resolves false; reset clears it.
  await page.getByRole("button", { name: "Fail inline" }).click();
  await page.waitForFunction(
    () =>
      document.getElementById("inline-failure")?.textContent ===
        "Inline boom" &&
      document.getElementById("last-result")?.textContent === "false",
  );
  await page.getByRole("button", { name: "Reset inline" }).click();
  await page.waitForFunction(
    () => document.getElementById("inline-failure")?.textContent === "none",
  );

  // Failure cleared automatically when a new run starts.
  await page.getByRole("button", { name: "Fail inline" }).click();
  await page.waitForFunction(
    () =>
      document.getElementById("inline-failure")?.textContent === "Inline boom",
  );
  await page.getByRole("button", { name: "Start inline" }).click();
  await page.waitForFunction(
    () =>
      document.getElementById("inline-pending")?.textContent === "true" &&
      document.getElementById("inline-failure")?.textContent === "none",
  );
  await page.getByRole("button", { name: "Finish inline" }).click();
  await page.waitForFunction(
    () => document.getElementById("inline-pending")?.textContent === "false",
  );

  // With onError, failure stays null and onError receives non-null messages only.
  await page.getByRole("button", { name: "Fail hosted" }).click();
  await page.waitForFunction(
    () =>
      document.getElementById("hosted-errors")?.textContent === "Hosted boom" &&
      document.getElementById("last-result")?.textContent === "false",
  );
  assert.equal(await page.locator("#hosted-failure").textContent(), "none");
  await page.getByRole("button", { name: "Silent hosted" }).click();
  await page.waitForFunction(
    () =>
      document.getElementById("hosted-errors")?.textContent === "Hosted boom",
  );
  assert.equal(await page.locator("#hosted-failure").textContent(), "none");

  // FormDialog forwards size and submitVariant, handles pending, error, and close on success.
  await page.getByRole("button", { name: "Open form" }).click();
  const dialog = page.getByRole("dialog", { name: "Reject item" });
  await dialog.waitFor();
  assert.equal(await dialog.getAttribute("data-size"), "wide");
  const submit = dialog.getByRole("button", { name: "Reject" });
  assert.match((await submit.getAttribute("class")) ?? "", /od-button-danger/);

  await submit.click();
  await page.waitForFunction(
    () =>
      document
        .querySelector("dialog[open] button[type='submit']")
        ?.getAttribute("aria-busy") === "true",
  );
  assert.equal(
    await dialog.getByRole("button", { name: "Cancel" }).isDisabled(),
    true,
  );

  // First submission fails: alert appears and dialog stays open.
  await page.evaluate(() => window.finishDialog());
  await dialog
    .getByRole("alert")
    .filter({ hasText: "Reject failed" })
    .waitFor();

  // Second submission succeeds: dialog closes and clears error on reopen.
  await submit.click();
  await page.waitForFunction(
    () =>
      document
        .querySelector("dialog[open] button[type='submit']")
        ?.getAttribute("aria-busy") === "true",
  );
  await page.evaluate(() => window.finishDialog());
  await page.waitForFunction(
    () => document.querySelector("dialog[open]") === null,
  );
  await page.getByRole("button", { name: "Open form" }).click();
  await dialog.waitFor();
  assert.equal(await dialog.getByRole("alert").count(), 0);

  assert.deepEqual(errors, []);
  await page.close();
} finally {
  await browser.close();
  rmSync(directory, { recursive: true, force: true });
}
console.log("Async action and FormDialog browser checks passed.");
