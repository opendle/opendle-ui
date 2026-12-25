import { strict as assert } from "node:assert";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import AxeBuilder from "@axe-core/playwright";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

const repositoryRoot = fileURLToPath(new URL("..", import.meta.url));
const fixtureSource = String.raw`
import React, { StrictMode, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  AdvancedFieldsDisclosure,
  AsyncSearchableSelect,
  Button,
  CheckboxControl,
  DateTime,
  FileDropZone,
  FormActions,
  FormField,
  FormSection,
  InlineAlert,
  NumberControl,
  SearchableSelect,
  SelectControl,
  SecretRevealPanel,
  SwitchControl,
  TextareaControl,
  TextControl,
  YamlEditor,
} from "./dist/index.js";

const options = [
  { value: "alpha", label: "Alpha model", description: "Fast text model" },
  { value: "beta", label: "Beta model", description: "Not available", disabled: true },
  { value: "gamma", label: "Gamma vision", description: "Image input" },
];

const asyncSelectorEvents = [];
const asyncSelectorAttempts = new Map();
window.asyncSelectorEvents = asyncSelectorEvents;

const originalPromiseAll = Promise.all.bind(Promise);
let yamlRuntimeLoadAttempt = 0;
window.yamlRuntimeLoadAttempt = 0;
window.yamlRuntimeLoadArmed = false;
Promise.all = (values) => {
  const entries = Array.from(values);
  if (!window.yamlRuntimeLoadArmed) return originalPromiseAll(entries);
  yamlRuntimeLoadAttempt += 1;
  window.yamlRuntimeLoadAttempt = yamlRuntimeLoadAttempt;
  const result = originalPromiseAll(entries);
  if (yamlRuntimeLoadAttempt === 1) {
    return result.then(() => {
      throw new Error("Simulated YAML editor load failure.");
    });
  }
  window.yamlRuntimeLoadArmed = false;
  Promise.all = originalPromiseAll;
  return result.then(
    (modules) =>
      new Promise((resolve) => {
        window.setTimeout(() => resolve(modules), 600);
      }),
  );
};

function yamlCompletion(context) {
  const word = context.matchBefore(/\w*/);
  if (!word || (word.from === word.to && !context.explicit)) return null;
  if (context.state.sliceDoc(word.from, word.to) === "asy") {
    return new Promise((resolve) => {
      window.setTimeout(() => {
        resolve({
          from: word.from,
          options: [{ apply: "asyncField:", label: "asyncField:", type: "property" }],
        });
      }, 150);
    });
  }
  return {
    from: word.from,
    options: [{ apply: "service:", label: "service:", type: "property" }],
  };
}

const yamlCompletionSources = [yamlCompletion];

function waitForAsyncResult(delay, signal, event, ignoreAbort = false) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      settled = true;
      resolve();
    }, delay);
    signal.addEventListener("abort", () => {
      if (settled) return;
      event.aborted = true;
      if (ignoreAbort) return;
      window.clearTimeout(timer);
      reject(new DOMException("The request was cancelled.", "AbortError"));
    }, { once: true });
  });
}

async function loadAsyncOptions({ cursor, query, signal }) {
  const event = {
    aborted: false,
    cursor,
    query,
    startedAt: performance.now(),
  };
  asyncSelectorEvents.push(event);
  const key = query + ":" + (cursor ?? "initial");
  const attempt = (asyncSelectorAttempts.get(key) ?? 0) + 1;
  asyncSelectorAttempts.set(key, attempt);
  const staleRequest =
    query === "slow-resolve" ||
    query === "slow-reject" ||
    (query === "selection-loading" && cursor === "selection-page-2");
  const cursorRequest = query === "cursor" && cursor === "page-2";
  await waitForAsyncResult(
    staleRequest ? 550 : cursorRequest ? 120 : 35,
    signal,
    event,
    staleRequest,
  );

  if (query === "slow-reject") throw new Error("Late search failure");
  if (query === "fail" && attempt === 1) throw new Error("Search failure");
  if (cursorRequest && attempt === 1) throw new Error("Cursor failure");
  if (query === "empty") return { options: [] };
  if (query === "invalid-cursor") {
    return {
      nextCursor: " ",
      options: [{ value: "invalid-cursor-result", label: "Invalid cursor result" }],
    };
  }
  if (query === "cursor-cycle" && cursor === null) {
    return {
      nextCursor: "cycle-a",
      options: [{ value: "cycle-one", label: "Cycle one" }],
    };
  }
  if (query === "cursor-cycle" && cursor === "cycle-a") {
    return {
      nextCursor: "cycle-b",
      options: [{ value: "cycle-two", label: "Cycle two" }],
    };
  }
  if (query === "cursor-cycle" && cursor === "cycle-b") {
    return {
      nextCursor: "cycle-a",
      options: [{ value: "cycle-three", label: "Cycle three" }],
    };
  }
  if (query === "selection-loading" && cursor === null) {
    return {
      nextCursor: "selection-page-2",
      options: [{ value: "selection-one", label: "Selection one" }],
    };
  }
  if (query === "selection-loading" && cursor === "selection-page-2") {
    return {
      options: [{ value: "selection-two", label: "Selection two" }],
    };
  }
  if (query === "cursor" && cursor === null) {
    return {
      nextCursor: "page-2",
      options: [{ value: "page-one", label: "Page one" }],
    };
  }
  if (cursorRequest) {
    return {
      options: [
        { value: "page-one", label: "Page one duplicate" },
        { value: "page-two", label: "Page two" },
      ],
    };
  }
  if (query === "slow-resolve") {
    return { options: [{ value: "stale", label: "Stale resolve" }] };
  }
  if (query === "fail") {
    return { options: [{ value: "recovered", label: "Recovered result" }] };
  }
  if (query === "") {
    return {
      options: [
        { value: "alpha-service", label: "Alpha service" },
        { value: "beta-service", label: "Beta service" },
      ],
    };
  }
  return {
    options: [{ value: query, label: "Result for " + query }],
  };
}

function Fixture() {
  const [model, setModel] = useState("alpha");
  const [files, setFiles] = useState([]);
  const [fileEvents, setFileEvents] = useState(0);
  const [copied, setCopied] = useState("");
  const [secret, setSecret] = useState("router-secret-value");
  const [textValue, setTextValue] = useState("Initial text");
  const [numberValue, setNumberValue] = useState(2);
  const [selectValue, setSelectValue] = useState("alpha");
  const [textareaValue, setTextareaValue] = useState("Initial details");
  const [checkboxValue, setCheckboxValue] = useState(false);
  const [switchValue, setSwitchValue] = useState(false);
  const [asyncSelection, setAsyncSelection] = useState({
    value: "alpha-service",
    label: "Alpha service",
  });
  const [immediateSelection, setImmediateSelection] = useState(null);
  const [showUnmountSelector, setShowUnmountSelector] = useState(true);
  const [showYamlEditor, setShowYamlEditor] = useState(false);
  const [yamlDisabled, setYamlDisabled] = useState(false);
  const [yamlHostFrozen, setYamlHostFrozen] = useState(false);
  const [yamlReadOnly, setYamlReadOnly] = useState(false);
  const [yamlSource, setYamlSource] = useState(
    "service:\n  apiName: root\n  settings:\n    enabled: true\n",
  );
  const yamlEditorRef = useRef(null);
  const invalidYamlStart = yamlSource.indexOf("invalid");
  const yamlDiagnostics = invalidYamlStart === -1 ? [] : [{
    from: invalidYamlStart,
    message: "Close the YAML sequence.",
    severity: "error",
    to: yamlSource.length + 100,
  }];
  return <main>
    <h1>Shared form controls</h1>
    <FormSection
      actions={<Button>Save settings</Button>}
      columns={2}
      description="Use shared controls for current service settings."
      legend="Service settings"
    >
      <FormField
        error="Use a unique provider name."
        help="This name is part of the public API."
        label="Provider name"
        requirement="required"
      >
        <input defaultValue="provider-a" name="provider" required />
      </FormField>
      <SearchableSelect
        help="Search by model name or capability."
        label="Model"
        maxVisibleOptions={2}
        name="model"
        onChange={(value) => setModel(value)}
        options={options}
        required
        value={model}
      />
      <AdvancedFieldsDisclosure
        description="Only set a limit when the provider requires one."
        summary="Advanced provider fields"
      >
        <FormField label="Token limit" requirement="optional">
          <input min="1" type="number" />
        </FormField>
      </AdvancedFieldsDisclosure>
      <FileDropZone
        accept="text/plain"
        description="Text files, up to the host limit."
        inputLabel="Local text files"
        multiple
        onFiles={(nextFiles) => {
          setFiles(nextFiles.map((file) => file.name));
          setFileEvents((value) => value + 1);
        }}
        title="Drop files here"
      />
    </FormSection>
    <FormSection legend="Asynchronous selector">
      <AsyncSearchableSelect
        allowNoSelection
        help="Search one bounded host source."
        label="Asynchronous service"
        loadOptions={loadAsyncOptions}
        name="async-service"
        noSelectionLabel="No service"
        onChange={setAsyncSelection}
        value={asyncSelection}
      />
      <output aria-label="Selected asynchronous service">
        {asyncSelection?.value ?? ""}
      </output>
      <AsyncSearchableSelect
        debounceMs={0}
        label="Immediate asynchronous service"
        loadOptions={loadAsyncOptions}
        onChange={setImmediateSelection}
        value={immediateSelection}
      />
      {showUnmountSelector ? <AsyncSearchableSelect
        debounceMs={0}
        label="Unmounted asynchronous service"
        loadOptions={loadAsyncOptions}
        onChange={() => undefined}
        value={null}
      /> : null}
      <Button onClick={() => setShowUnmountSelector(false)}>
        Unmount asynchronous selector
      </Button>
    </FormSection>
    <FormSection columns={2} legend="Controlled fields">
      <TextControl
        error="Review the text."
        help="Enter shared text."
        label="Shared text"
        onChange={(event) => setTextValue(event.currentTarget.value)}
        required
        value={textValue}
      />
      <NumberControl
        error="Review the number."
        help="Enter a shared number."
        label="Shared number"
        min={0}
        onChange={(event) => setNumberValue(Number(event.currentTarget.value))}
        required
        value={numberValue}
      />
      <SelectControl
        error="Review the choice."
        help="Select one shared choice."
        label="Shared choice"
        onChange={(event) => setSelectValue(event.currentTarget.value)}
        required
        value={selectValue}
      >
        <option value="" disabled>Select</option>
        <option value="alpha">Alpha</option>
        <option value="gamma">Gamma</option>
      </SelectControl>
      <TextareaControl
        error="Review the details."
        help="Enter shared details."
        label="Shared details"
        maxHeight={null}
        maxLength={200}
        onChange={(event) => setTextareaValue(event.currentTarget.value)}
        required
        value={textareaValue}
      />
      <CheckboxControl
        checked={checkboxValue}
        error="Review the checkbox."
        help="Select the shared checkbox."
        label="Shared checkbox"
        onChange={(event) => setCheckboxValue(event.currentTarget.checked)}
        required
      />
      <SwitchControl
        checked={switchValue}
        error="Review the switch."
        help="Enable the shared switch."
        label="Shared switch"
        onChange={(event) => setSwitchValue(event.currentTarget.checked)}
        required
      />
      <TextControl disabled label="Disabled text" onChange={() => undefined} value="Text" />
      <NumberControl disabled label="Disabled number" onChange={() => undefined} value={1} />
      <SelectControl disabled label="Disabled choice" onChange={() => undefined} value="alpha">
        <option value="alpha">Alpha</option>
      </SelectControl>
      <TextareaControl disabled label="Disabled details" onChange={() => undefined} value="Details" />
      <CheckboxControl checked disabled label="Disabled checkbox" onChange={() => undefined} />
      <SwitchControl checked disabled label="Disabled switch" onChange={() => undefined} />
    </FormSection>
    <output aria-label="Shared text value">{textValue}</output>
    <output aria-label="Shared number value">{numberValue}</output>
    <output aria-label="Shared choice value">{selectValue}</output>
    <output aria-label="Shared details value">{textareaValue}</output>
    <output aria-label="Shared checkbox value">{String(checkboxValue)}</output>
    <output aria-label="Shared switch value">{String(switchValue)}</output>
    <section className="yaml-browser-panel" aria-label="YAML editor panel">
      {showYamlEditor ? <YamlEditor
        completionSources={yamlCompletionSources}
        diagnostics={yamlDiagnostics}
        disabled={yamlDisabled}
        label="Ontology YAML"
        onChange={(source) => {
          if (!yamlHostFrozen) setYamlSource(source);
        }}
        readOnly={yamlReadOnly}
        ref={yamlEditorRef}
        value={yamlSource}
      /> : null}
      <div className="yaml-browser-actions">
        <Button onClick={() => yamlEditorRef.current?.focus()}>
          Focus YAML editor
        </Button>
        <Button onClick={() => setYamlSource("service:\napiName: root")}>
          Start YAML indentation
        </Button>
        <Button onClick={() => setYamlSource("ser")}>
          Start YAML completion
        </Button>
        <Button onClick={() => setYamlSource("asy")}>
          Start async YAML completion
        </Button>
        <Button onClick={() => setYamlSource("external: true\n")}>
          Replace YAML source
        </Button>
        <Button onClick={() => setYamlHostFrozen((value) => !value)}>
          Toggle frozen YAML host
        </Button>
        <Button onClick={() => setYamlReadOnly((value) => !value)}>
          Toggle YAML read only
        </Button>
        <Button onClick={() => setYamlDisabled((value) => !value)}>
          Toggle YAML disabled
        </Button>
        <Button onClick={() => setShowYamlEditor((value) => !value)}>
          {showYamlEditor ? "Unmount YAML editor" : "Mount YAML editor"}
        </Button>
      </div>
      <output aria-label="Controlled YAML source">{yamlSource}</output>
    </section>
    <output aria-label="Selected model">{model}</output>
    <output aria-label="Selected files">{files.join(", ")}</output>
    <output aria-label="File selection events">{fileEvents}</output>
    <InlineAlert title="Review needed" tone="warning">
      Check the provider limit before you save.
    </InlineAlert>
    <h2>Credentials</h2>
    {secret ? <SecretRevealPanel
      copySecret={async (value) => setCopied(value)}
      headingLevel="h3"
      onDismiss={() => setSecret("")}
      secret={secret}
      secretLabel="Service key"
      title="Store this key now"
    /> : null}
    {secret ? <Button onClick={() => setSecret("replacement-secret-value")}>
      Replace secret
    </Button> : null}
    <output aria-label="Copied secret">{copied}</output>
    <p>Created <DateTime
      format={{ dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }}
      locale="en-GB"
      value="2026-08-25T13:45:00Z"
    /></p>
    <FormActions alignment="between">
      <Button variant="quiet">Cancel</Button>
      <Button>Continue</Button>
    </FormActions>
  </main>;
}

createRoot(document.getElementById("root")).render(<StrictMode><Fixture /></StrictMode>);
`;

const bundle = await build({
  bundle: true,
  format: "iife",
  jsx: "automatic",
  logLevel: "silent",
  platform: "browser",
  stdin: {
    contents: fixtureSource,
    loader: "jsx",
    resolveDir: repositoryRoot,
    sourcefile: "form-controls-browser-fixture.jsx",
  },
  write: false,
});
const browserScript = bundle.outputFiles[0]?.text;
assert.ok(browserScript, "The form controls fixture must build one script.");
const css = (
  await Promise.all(
    ["tokens.css", "select-control.css"].map((name) =>
      readFile(new URL(`../styles/${name}`, import.meta.url), "utf8"),
    ),
  )
).join("\n");
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Form control checks</title><style>${css}main{display:grid;width:min(100% - 2rem,64rem);margin:2rem auto;gap:1rem}.yaml-browser-panel{display:grid;min-width:0;min-height:30rem;gap:.75rem}.yaml-browser-actions{display:flex;flex-wrap:wrap;gap:.5rem}</style></head><body><div id="root"></div></body></html>`;
const browser = await chromium.launch({
  executablePath: existsSync("/usr/bin/google-chrome")
    ? "/usr/bin/google-chrome"
    : undefined,
  headless: true,
});

async function loadFixture(page) {
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setContent(html);
  await page.addScriptTag({ content: browserScript });
  await page.getByRole("heading", { name: "Shared form controls" }).waitFor();
  return errors;
}

async function waitForYamlCompletion(page, name) {
  await page.getByRole("option", { name, exact: true }).waitFor();
  // CodeMirror 6.20.3 ignores Enter for 75 ms after the completion list opens.
  await page.waitForTimeout(100);
}

try {
  const desktopContext = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const desktop = await desktopContext.newPage();
  const desktopErrors = await loadFixture(desktop);

  const yamlTextbox = desktop.getByRole("textbox", { name: "Ontology YAML" });
  const yamlSourceOutput = desktop.getByRole("status", {
    name: "Controlled YAML source",
  });
  const yamlLoadAlert = desktop.getByRole("alert").filter({
    hasText: "Could not load the YAML editor.",
  });
  await desktop.evaluate(() => {
    window.yamlRuntimeLoadArmed = true;
  });
  await desktop.getByRole("button", { name: "Mount YAML editor" }).click();
  await yamlLoadAlert.waitFor();
  await desktop.getByRole("button", { name: "Retry YAML editor" }).click();
  await desktop.getByText("Loading YAML editor…", { exact: true }).waitFor();
  await desktop.waitForFunction(() => window.yamlRuntimeLoadAttempt === 2);
  await desktop.getByRole("button", { name: "Unmount YAML editor" }).click();
  assert.equal(await yamlTextbox.count(), 0);
  await desktop.getByRole("button", { name: "Mount YAML editor" }).click();
  await desktop.getByRole("button", { name: "Focus YAML editor" }).click();
  await yamlTextbox.waitFor();
  assert.equal(
    await desktop.getByText("Loading YAML editor…", { exact: true }).count(),
    0,
    "The YAML editor must clear its loading state after it mounts.",
  );
  assert.equal(
    await desktop.locator(".od-yaml-editor .cm-editor").count(),
    1,
    "A late runtime result must mount only the current YAML editor.",
  );
  assert.equal(
    await yamlTextbox.evaluate((element) => element === document.activeElement),
    true,
    "A focus request during runtime loading must focus the mounted editor.",
  );
  assert.match(
    (await yamlTextbox.getAttribute("id")) ?? "",
    /^od-yaml-editor-/,
    "The public editor identifier must belong to the editable textbox.",
  );
  assert.equal(await yamlTextbox.getAttribute("aria-multiline"), "true");
  const yamlDescriptionIds = (
    (await yamlTextbox.getAttribute("aria-describedby")) ?? ""
  )
    .split(" ")
    .filter(Boolean);
  assert.equal(yamlDescriptionIds.length, 1);
  assert.equal(
    await desktop
      .locator(`[id=${JSON.stringify(yamlDescriptionIds[0])}]`)
      .evaluate((element) => element.tagName),
    "OUTPUT",
    "The YAML editor must describe itself with its live diagnostic status.",
  );
  assert.equal(
    await desktop.locator(".od-yaml-editor .cm-lineNumbers").count(),
    1,
    "The YAML editor must show one line-number gutter.",
  );
  assert.equal(
    await desktop.locator(".od-yaml-editor .cm-foldGutter").count(),
    1,
    "The YAML editor must show one fold gutter.",
  );
  const foldControl = desktop
    .locator(
      '.od-yaml-editor .cm-foldGutter .cm-gutterElement span[title="Fold line"]',
    )
    .first();
  await foldControl.click();
  assert.equal(
    await desktop.locator(".od-yaml-editor .cm-foldPlaceholder").count(),
    1,
    "The YAML fold control must collapse a YAML mapping.",
  );
  await desktop.locator(".od-yaml-editor .cm-foldPlaceholder").click();
  assert.equal(
    await desktop.locator(".od-yaml-editor .cm-foldPlaceholder").count(),
    0,
    "The YAML fold placeholder must expand the mapping.",
  );
  await yamlTextbox.focus();
  await desktop.keyboard.press("Control+Home");
  await desktop.keyboard.press("Control+Shift+BracketLeft");
  assert.equal(
    await desktop.locator(".od-yaml-editor .cm-foldPlaceholder").count(),
    1,
    "The YAML fold keyboard action must collapse the mapping.",
  );
  await desktop.keyboard.press("Control+Shift+BracketRight");
  assert.equal(
    await desktop.locator(".od-yaml-editor .cm-foldPlaceholder").count(),
    0,
    "The YAML unfold keyboard action must expand the mapping.",
  );

  const focusYamlButton = desktop.getByRole("button", {
    name: "Focus YAML editor",
  });
  await focusYamlButton.click();
  await desktop.locator(".od-yaml-editor .cm-editor.cm-focused").waitFor();
  assert.equal(
    await yamlTextbox.evaluate((element) => element === document.activeElement),
    true,
    "The public focus handle must focus the editable YAML document.",
  );
  assert.equal(
    await yamlTextbox.evaluate(
      (element) =>
        getComputedStyle(element.closest(".cm-editor")).outlineStyle !== "none",
    ),
    true,
    "The YAML editor must show a focus outline.",
  );
  await desktop.keyboard.press("Control+f");
  const yamlSearch = desktop.locator(
    '.od-yaml-editor .cm-search input[name="search"]',
  );
  await yamlSearch.fill("root");
  assert.equal(await yamlSearch.isVisible(), true);
  await desktop.keyboard.press("Escape");

  await desktop.getByRole("button", { name: "Start YAML indentation" }).click();
  await yamlTextbox.focus();
  await desktop.keyboard.press("Control+End");
  await desktop.keyboard.press("Home");
  await desktop.keyboard.press("Tab");
  assert.equal(
    await yamlSourceOutput.textContent(),
    "service:\n  apiName: root",
    "Tab must apply two-space YAML indentation and report the controlled source.",
  );

  await desktop.getByRole("button", { name: "Start YAML completion" }).click();
  await yamlTextbox.focus();
  await desktop.keyboard.press("Control+End");
  await desktop.keyboard.press("Control+Space");
  await waitForYamlCompletion(desktop, "service:");
  await desktop.keyboard.press("Enter");
  assert.equal(
    await yamlSourceOutput.textContent(),
    "service:",
    "A host completion source must update the controlled source.",
  );

  await desktop
    .getByRole("button", { name: "Start async YAML completion" })
    .click();
  await yamlTextbox.focus();
  await desktop.keyboard.press("Control+End");
  await desktop.keyboard.press("Control+Space");
  await desktop.getByRole("button", { name: "Replace YAML source" }).click();
  await desktop.waitForTimeout(200);
  assert.equal(
    await desktop.getByRole("option", { name: "asyncField:" }).count(),
    0,
    "A late completion result must not apply to a replaced source.",
  );
  await desktop
    .getByRole("button", { name: "Start async YAML completion" })
    .click();
  await yamlTextbox.focus();
  await desktop.keyboard.press("Control+End");
  await desktop.keyboard.press("Control+Space");
  await waitForYamlCompletion(desktop, "asyncField:");
  await desktop.keyboard.press("Enter");
  assert.equal(
    await yamlSourceOutput.textContent(),
    "asyncField:",
    "An asynchronous completion result must update the controlled source.",
  );

  await yamlTextbox.fill("invalid: [");
  assert.equal(await yamlSourceOutput.textContent(), "invalid: [");
  assert.equal(await yamlTextbox.getAttribute("aria-invalid"), "true");
  assert.match(
    (await desktop
      .getByRole("status", { name: "Ontology YAML status" })
      .textContent()) ?? "",
    /Error on line 1: Close the YAML sequence\./,
  );
  assert.equal(
    await desktop.locator(".od-yaml-editor .cm-lintRange-error").count(),
    1,
    "The host diagnostic must keep an inline error position.",
  );
  await desktop
    .getByRole("button", {
      name: "Go to error on line 1: Close the YAML sequence.",
    })
    .click();
  assert.equal(
    await yamlTextbox.evaluate((element) => element === document.activeElement),
    true,
    "A diagnostic action must focus its bounded editor range.",
  );

  await desktop.getByRole("button", { name: "Replace YAML source" }).click();
  assert.equal(await yamlSourceOutput.textContent(), "external: true\n");
  assert.equal(await yamlTextbox.textContent(), "external: true");
  await desktop
    .getByRole("button", { name: "Toggle frozen YAML host" })
    .click();
  await yamlTextbox.fill("unaccepted: true");
  await desktop.waitForFunction(
    () =>
      document.querySelector('.od-yaml-editor [role="textbox"]')
        ?.textContent === "external: true",
  );
  assert.equal(
    await yamlSourceOutput.textContent(),
    "external: true\n",
    "The CodeMirror view must return to the host value when a change is not accepted.",
  );
  await desktop
    .getByRole("button", { name: "Toggle frozen YAML host" })
    .click();
  await desktop.getByRole("button", { name: "Toggle YAML read only" }).click();
  assert.equal(await yamlTextbox.getAttribute("aria-readonly"), "true");
  await yamlTextbox.focus();
  await desktop.keyboard.press("Control+End");
  await desktop.keyboard.type("blocked");
  assert.equal(await yamlSourceOutput.textContent(), "external: true\n");
  await desktop.getByRole("button", { name: "Toggle YAML read only" }).click();
  await yamlTextbox.focus();
  await desktop
    .getByRole("button", { name: "Toggle YAML disabled" })
    .evaluate((button) => button.click());
  assert.equal(await yamlTextbox.getAttribute("aria-disabled"), "true");
  assert.equal(await yamlTextbox.getAttribute("tabindex"), "-1");
  assert.equal(
    await yamlTextbox.evaluate((element) => element === document.activeElement),
    false,
    "A YAML editor that becomes disabled must release focus.",
  );
  await focusYamlButton.click();
  assert.equal(
    await focusYamlButton.evaluate(
      (element) => element === document.activeElement,
    ),
    true,
    "The public focus handle must not focus a disabled YAML editor.",
  );
  await desktop.getByRole("button", { name: "Toggle YAML disabled" }).click();

  const asyncCombobox = desktop.getByRole("combobox", {
    name: "Asynchronous service",
    exact: true,
  });
  const asyncRoot = asyncCombobox.locator(
    "xpath=ancestor::div[contains(concat(' ', normalize-space(@class), ' '), ' od-async-searchable-select ')][1]",
  );
  await asyncCombobox.focus();
  assert.equal(
    await desktop
      .locator(".od-async-searchable-select-state")
      .getByText("Loading options…", { exact: true })
      .isVisible(),
    true,
    "The initial request must have a visible loading state.",
  );
  await desktop.getByRole("option", { name: "Alpha service" }).waitFor();
  assert.equal(
    await asyncRoot.locator("output.od-visually-hidden").textContent(),
    "2 options available.",
    "A completed search must announce its result count.",
  );
  assert.match(
    (await asyncCombobox.getAttribute("aria-activedescendant")) ?? "",
    /-choice-1$/,
    "The controlled selection must become the active descendant.",
  );
  await desktop.keyboard.press("ArrowDown");
  await desktop.keyboard.press("Enter");
  assert.equal(
    await desktop
      .getByRole("status", { name: "Selected asynchronous service" })
      .textContent(),
    "beta-service",
    "Arrow keys and Enter must commit the controlled selection.",
  );
  await asyncCombobox.click();
  await desktop.keyboard.press("ArrowDown");
  await desktop.keyboard.press("Enter");
  assert.equal(
    await desktop
      .getByRole("status", { name: "Selected asynchronous service" })
      .textContent(),
    "",
    "The optional no-selection choice must commit null.",
  );

  const eventCountBeforeDebounce = await desktop.evaluate(
    () => window.asyncSelectorEvents.length,
  );
  await asyncCombobox.focus();
  await asyncCombobox.fill("debounce-first");
  await desktop.waitForTimeout(100);
  await asyncCombobox.fill("debounce-final");
  await desktop.waitForTimeout(140);
  assert.equal(
    await desktop.evaluate(
      (start) => window.asyncSelectorEvents.slice(start).length,
      eventCountBeforeDebounce,
    ),
    0,
    "Search must wait for the default 250 ms debounce.",
  );
  await desktop
    .getByRole("option", {
      name: "Result for debounce-final",
    })
    .waitFor();
  assert.deepEqual(
    await desktop.evaluate(
      (start) =>
        window.asyncSelectorEvents.slice(start).map((event) => event.query),
      eventCountBeforeDebounce,
    ),
    ["debounce-final"],
    "The debounce must issue only the final search.",
  );

  await asyncCombobox.fill("slow-resolve");
  await desktop.waitForTimeout(280);
  await asyncCombobox.fill("fresh-result");
  await desktop
    .getByRole("option", {
      name: "Result for fresh-result",
    })
    .waitFor();
  await desktop.waitForTimeout(320);
  assert.equal(
    await desktop.getByRole("option", { name: "Stale resolve" }).count(),
    0,
    "A late resolved request must not replace current options.",
  );
  assert.equal(
    await desktop.evaluate(() =>
      window.asyncSelectorEvents.some(
        (event) => event.query === "slow-resolve" && event.aborted,
      ),
    ),
    true,
    "A new search must abort the prior signal.",
  );

  await asyncCombobox.fill("slow-reject");
  await desktop.waitForTimeout(280);
  await asyncCombobox.fill("after-reject");
  await desktop
    .getByRole("option", {
      name: "Result for after-reject",
    })
    .waitFor();
  await desktop.waitForTimeout(320);
  assert.equal(
    await desktop.getByText("Unable to load options.", { exact: true }).count(),
    0,
    "A late rejected request must not replace current error state.",
  );

  const closeEventStart = await desktop.evaluate(
    () => window.asyncSelectorEvents.length,
  );
  await asyncCombobox.fill("slow-resolve");
  await desktop.waitForFunction(
    (start) =>
      window.asyncSelectorEvents
        .slice(start)
        .some((event) => event.query === "slow-resolve"),
    closeEventStart,
  );
  await desktop.keyboard.press("Escape");
  await desktop.waitForTimeout(600);
  assert.equal(
    await asyncRoot.getByRole("listbox").count(),
    0,
    "Escape must close the asynchronous selector.",
  );
  assert.deepEqual(
    await desktop.evaluate(
      (start) =>
        window.asyncSelectorEvents.slice(start).map((event) => ({
          aborted: event.aborted,
          query: event.query,
        })),
      closeEventStart,
    ),
    [{ aborted: true, query: "slow-resolve" }],
    "Close must abort the request and must not start a closed search.",
  );

  await asyncCombobox.fill("empty");
  await desktop
    .locator(".od-async-searchable-select-state")
    .getByText("No options found.", { exact: true })
    .waitFor();
  assert.equal(
    await desktop.getByRole("option", { name: "No service" }).count(),
    1,
    "The empty state must keep the optional no-selection choice.",
  );

  await asyncCombobox.fill("fail");
  await desktop
    .locator(".od-async-searchable-select-state")
    .getByText("Unable to load options.", { exact: true })
    .waitFor();
  await desktop.getByRole("button", { name: "Retry", exact: true }).click();
  await desktop.getByRole("option", { name: "Recovered result" }).waitFor();

  await asyncCombobox.fill("cursor");
  await desktop.getByRole("option", { name: "Page one" }).waitFor();
  const loadMore = desktop.getByRole("button", { name: "Load more" });
  await loadMore.focus();
  await desktop.keyboard.press("Enter");
  await desktop
    .getByRole("button", { name: "Loading more options…" })
    .waitFor();
  await desktop
    .locator(".od-async-searchable-select-cursor")
    .getByText("Unable to load more options.", { exact: true })
    .waitFor();
  assert.equal(
    await asyncCombobox.evaluate(
      (element) => element === document.activeElement,
    ),
    true,
    "A failed cursor request must return focus to the combobox.",
  );
  const cursorRetry = desktop.getByRole("button", {
    name: "Retry",
    exact: true,
  });
  await cursorRetry.focus();
  await desktop.keyboard.press("Enter");
  await desktop.getByRole("option", { name: "Page two" }).waitFor();
  assert.equal(
    await desktop.getByRole("option", { name: "Page one" }).count(),
    1,
    "A cursor page must keep one stable copy of each option value.",
  );
  assert.deepEqual(
    await asyncRoot.getByRole("option").allTextContents(),
    ["No service", "Page one", "Page two"],
    "Cursor pages must keep stable first-seen order.",
  );
  assert.equal(
    await asyncCombobox.evaluate(
      (element) => element === document.activeElement,
    ),
    true,
    "A successful cursor request must return focus to the combobox.",
  );
  assert.equal(
    await desktop.getByRole("button", { name: "Load more" }).count(),
    0,
    "The cursor action must stop after the last page.",
  );

  await asyncCombobox.fill("cursor-cycle");
  await asyncRoot.getByRole("option", { name: "Cycle one" }).waitFor();
  await asyncRoot.getByRole("button", { name: "Load more" }).click();
  await asyncRoot.getByRole("option", { name: "Cycle two" }).waitFor();
  await asyncRoot.getByRole("button", { name: "Load more" }).click();
  await asyncRoot.getByRole("option", { name: "Cycle three" }).waitFor();
  assert.equal(
    await asyncRoot.getByRole("button", { name: "Load more" }).count(),
    0,
    "A cursor cycle must stop before it can request an earlier page again.",
  );

  await asyncCombobox.fill("invalid-cursor");
  await asyncRoot
    .getByRole("option", { name: "Invalid cursor result" })
    .waitFor();
  assert.equal(
    await asyncRoot.getByRole("button", { name: "Load more" }).count(),
    0,
    "A blank cursor must not create a load-more request.",
  );

  await asyncCombobox.fill("selection-loading");
  const selectionOne = asyncRoot.getByRole("option", {
    name: "Selection one",
  });
  await selectionOne.waitFor();
  const selectionRequestStart = await desktop.evaluate(
    () => window.asyncSelectorEvents.length,
  );
  await asyncRoot.getByRole("button", { name: "Load more" }).click();
  await asyncRoot
    .getByRole("button", { name: "Loading more options…" })
    .waitFor();
  await selectionOne.dispatchEvent("pointerdown", {
    button: 0,
    pointerType: "mouse",
  });
  assert.equal(
    await desktop
      .getByRole("status", { name: "Selected asynchronous service" })
      .textContent(),
    "selection-one",
    "A pointer selection must commit the controlled option.",
  );
  assert.equal(
    await asyncCombobox.evaluate(
      (element) => element === document.activeElement,
    ),
    true,
    "A pointer selection must keep focus on the combobox.",
  );
  await desktop.waitForTimeout(600);
  assert.deepEqual(
    await desktop.evaluate(
      (start) =>
        window.asyncSelectorEvents.slice(start).map((event) => ({
          aborted: event.aborted,
          cursor: event.cursor,
        })),
      selectionRequestStart,
    ),
    [{ aborted: true, cursor: "selection-page-2" }],
    "Selection must invalidate an active cursor request.",
  );

  await asyncCombobox.fill("selection-loading");
  await asyncRoot.getByRole("option", { name: "Selection one" }).waitFor();
  const focusLeaveRequestStart = await desktop.evaluate(
    () => window.asyncSelectorEvents.length,
  );
  await asyncRoot.getByRole("button", { name: "Load more" }).click();
  await asyncRoot
    .getByRole("button", { name: "Loading more options…" })
    .waitFor();
  const saveSettings = desktop.getByRole("button", { name: "Save settings" });
  await saveSettings.focus();
  await desktop.waitForTimeout(600);
  assert.equal(
    await asyncRoot.getByRole("listbox").count(),
    0,
    "Leaving the selector root must close the listbox.",
  );
  assert.deepEqual(
    await desktop.evaluate(
      (start) =>
        window.asyncSelectorEvents
          .slice(start)
          .filter((event) => event.cursor === "selection-page-2")
          .map((event) => ({
            aborted: event.aborted,
            cursor: event.cursor,
          })),
      focusLeaveRequestStart,
    ),
    [{ aborted: true, cursor: "selection-page-2" }],
    "Leaving a cursor action must abort its request.",
  );
  assert.equal(
    await saveSettings.evaluate(
      (element) => element === document.activeElement,
    ),
    true,
    "A stale cursor completion must not steal focus after the selector closes.",
  );

  const unmountedCombobox = desktop.getByRole("combobox", {
    name: "Unmounted asynchronous service",
  });
  const unmountRequestStart = await desktop.evaluate(
    () => window.asyncSelectorEvents.length,
  );
  await unmountedCombobox.fill("slow-resolve");
  await desktop.waitForFunction(
    (start) =>
      window.asyncSelectorEvents
        .slice(start)
        .some((event) => event.query === "slow-resolve"),
    unmountRequestStart,
  );
  await desktop
    .getByRole("button", { name: "Unmount asynchronous selector" })
    .evaluate((button) => button.click());
  await desktop.waitForTimeout(50);
  assert.deepEqual(
    await desktop.evaluate(
      (start) =>
        window.asyncSelectorEvents
          .slice(start)
          .filter((event) => event.query === "slow-resolve")
          .map((event) => ({
            aborted: event.aborted,
            query: event.query,
          })),
      unmountRequestStart,
    ),
    [{ aborted: true, query: "slow-resolve" }],
    "Unmount must abort the current request.",
  );

  const immediateCombobox = desktop.getByRole("combobox", {
    name: "Immediate asynchronous service",
  });
  const immediateEventCount = await desktop.evaluate(
    () => window.asyncSelectorEvents.length,
  );
  await immediateCombobox.fill("host-zero-debounce");
  await desktop
    .getByRole("option", {
      name: "Result for host-zero-debounce",
    })
    .waitFor();
  assert.equal(
    await desktop.evaluate(
      (start) =>
        window.asyncSelectorEvents
          .slice(start)
          .some((event) => event.query === "host-zero-debounce"),
      immediateEventCount,
    ),
    true,
    "The host must be able to replace the default debounce.",
  );

  await desktop.keyboard.press("Tab");

  assert.equal(
    await desktop
      .getByRole("textbox", { name: "Provider name", exact: true })
      .count(),
    1,
    "The visual requirement must not change the control accessible name.",
  );

  const sharedControls = [
    desktop.getByRole("textbox", { name: "Shared text" }),
    desktop.getByRole("spinbutton", { name: "Shared number" }),
    desktop.getByRole("combobox", { name: "Shared choice" }),
    desktop.getByRole("textbox", { name: "Shared details" }),
    desktop.getByRole("checkbox", { name: "Shared checkbox" }),
    desktop.getByRole("switch", { name: "Shared switch" }),
  ];
  for (const control of sharedControls) {
    const describedBy = (await control.getAttribute("aria-describedby")) ?? "";
    const descriptionIds = describedBy.split(" ").filter(Boolean);
    assert.equal(descriptionIds.length, 2);
    assert.equal(await control.getAttribute("aria-invalid"), "true");
    assert.notEqual(await control.getAttribute("required"), null);
    for (const descriptionId of descriptionIds) {
      assert.equal(
        await desktop.locator(`[id=${JSON.stringify(descriptionId)}]`).count(),
        1,
      );
    }
    await control.focus();
    assert.equal(
      await control.evaluate(
        (element) => getComputedStyle(element).outlineStyle !== "none",
      ),
      true,
      "Each shared control must have a visible focus outline.",
    );
  }
  await sharedControls[0].focus();
  for (const nextControl of sharedControls.slice(1)) {
    await desktop.keyboard.press("Tab");
    assert.equal(
      await nextControl.evaluate(
        (element) => element === document.activeElement,
      ),
      true,
      `Shared controls must keep DOM focus order; active element is ${await desktop.evaluate(() => document.activeElement?.outerHTML)}.`,
    );
  }

  await sharedControls[0].fill("Changed text");
  await sharedControls[1].fill("8");
  const choice = sharedControls[2];
  const choiceList = desktop.getByRole("option", { name: "Gamma" });
  const choiceOpen = () =>
    choice.evaluate((element) => element.matches(":open"));
  await choice.click();
  assert.equal(await choiceOpen(), true);
  assert.equal(
    await choice.locator('option[value=""]').isVisible(),
    false,
    "The prompt must not be a choice of the list.",
  );
  await desktop.keyboard.press("Escape");
  assert.equal(await choiceOpen(), false);
  assert.equal(await choice.inputValue(), "alpha");
  await choice.press("Enter");
  assert.equal(await choiceOpen(), true);
  await choiceList.click();
  assert.equal(await choiceOpen(), false);
  const details = sharedControls[3];
  const initialHeight = (await details.boundingBox()).height;
  await details.fill("Line\n".repeat(20));
  assert.ok((await details.boundingBox()).height > initialHeight);
  assert.ok(
    await details.evaluate((area) => area.scrollHeight <= area.clientHeight),
  );
  await desktop.getByText("100 / 200", { exact: true }).waitFor();
  await details.fill("Changed details");
  assert.equal((await details.boundingBox()).height, initialHeight);
  await desktop.getByText("15 / 200", { exact: true }).waitFor();
  await sharedControls[4].focus();
  await desktop.keyboard.press("Space");
  await sharedControls[5].focus();
  await desktop.keyboard.press("Space");
  assert.equal(
    await desktop
      .getByRole("status", { name: "Shared text value" })
      .textContent(),
    "Changed text",
  );
  assert.equal(
    await desktop
      .getByRole("status", { name: "Shared number value" })
      .textContent(),
    "8",
  );
  assert.equal(
    await desktop
      .getByRole("status", { name: "Shared choice value" })
      .textContent(),
    "gamma",
  );
  assert.equal(
    await desktop
      .getByRole("status", { name: "Shared details value" })
      .textContent(),
    "Changed details",
  );
  assert.equal(
    await desktop
      .getByRole("status", { name: "Shared checkbox value" })
      .textContent(),
    "true",
  );
  assert.equal(
    await desktop
      .getByRole("status", { name: "Shared switch value" })
      .textContent(),
    "true",
  );
  assert.equal(await sharedControls[4].isChecked(), true);
  assert.equal(await sharedControls[5].getAttribute("aria-checked"), "true");

  for (const name of [
    "Disabled text",
    "Disabled number",
    "Disabled choice",
    "Disabled details",
    "Disabled checkbox",
    "Disabled switch",
  ]) {
    assert.equal(await desktop.getByLabel(name).isDisabled(), true);
  }

  const combobox = desktop.getByRole("combobox", { name: "Model" });
  for (const control of [...sharedControls.slice(0, 4), combobox]) {
    await control.focus();
    assert.equal(
      await control.evaluate((element) => {
        const style = getComputedStyle(element);
        const width = parseFloat(style.outlineWidth);
        return width > 0 && width + parseFloat(style.outlineOffset) <= 0;
      }),
      true,
      "The focus outline must fit inside the field border.",
    );
  }
  const listbox = desktop.getByRole("listbox", { name: "Model" });
  await listbox.waitFor();
  assert.equal(await listbox.getByRole("option").count(), 3);
  assert.equal(
    await listbox.getByRole("option", { name: /Beta model/ }).isDisabled(),
    true,
  );

  await combobox.fill("vision");
  assert.equal(await listbox.getByRole("option").count(), 1);
  await desktop.keyboard.press("Enter");
  assert.equal(
    await desktop.getByRole("status", { name: "Selected model" }).textContent(),
    "gamma",
  );
  assert.equal(await combobox.inputValue(), "Gamma vision");
  assert.equal(await listbox.count(), 0);

  await desktop.getByRole("button", { name: "Save settings" }).focus();
  await combobox.focus();
  await combobox.fill("no match");
  assert.equal(
    await desktop.getByText("No matching options").isVisible(),
    true,
  );
  await desktop.keyboard.press("Escape");
  assert.equal(await combobox.inputValue(), "Gamma vision");
  assert.equal(await listbox.count(), 0);

  await desktop.getByRole("button", { name: "Save settings" }).focus();
  await combobox.focus();
  await listbox.waitFor();
  assert.match(
    (await combobox.getAttribute("aria-activedescendant")) ?? "",
    /-option-1$/,
    "A reopened list must activate the selected unfiltered option.",
  );
  await desktop.keyboard.press("Escape");

  const disclosure = desktop.getByText("Advanced provider fields", {
    exact: true,
  });
  await disclosure.click();
  assert.equal(
    await desktop
      .locator(".od-advanced-fields")
      .evaluate((element) => element.open),
    true,
  );

  const dropZone = desktop.locator(".od-file-drop-zone");
  await dropZone.evaluate((element) => {
    const transfer = new DataTransfer();
    transfer.items.add(
      new File(["shared"], "shared.txt", { type: "text/plain" }),
    );
    element.dispatchEvent(
      new DragEvent("dragenter", { bubbles: true, dataTransfer: transfer }),
    );
  });
  await desktop.waitForFunction(
    () =>
      document
        .querySelector(".od-file-drop-zone")
        ?.getAttribute("data-drag-active") === "true",
  );
  assert.equal(await dropZone.getAttribute("data-drag-active"), "true");
  await dropZone.evaluate((element) => {
    const transfer = new DataTransfer();
    transfer.items.add(
      new File(["shared"], "shared.txt", { type: "text/plain" }),
    );
    element.dispatchEvent(
      new DragEvent("drop", { bubbles: true, dataTransfer: transfer }),
    );
  });
  await desktop.waitForFunction(
    () =>
      document.querySelector('[aria-label="Selected files"]')?.textContent ===
      "shared.txt",
  );
  assert.equal(
    await desktop.getByRole("status", { name: "Selected files" }).textContent(),
    "shared.txt",
  );
  assert.equal(await dropZone.getAttribute("data-drag-active"), null);

  const fileInput = desktop.getByLabel("Local text files");
  const selectionEvents = desktop.getByRole("status", {
    name: "File selection events",
  });
  await fileInput.setInputFiles({
    name: "repeat.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("repeat"),
  });
  await fileInput.setInputFiles({
    name: "repeat.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("repeat"),
  });
  assert.equal(await selectionEvents.textContent(), "3");

  const copyButton = desktop.getByRole("button", { name: "Copy secret" });
  await copyButton.click();
  assert.equal(
    await desktop.getByRole("status", { name: "Copied secret" }).textContent(),
    "router-secret-value",
  );
  await desktop.getByRole("button", { name: "Copied" }).waitFor();
  assert.equal(
    await desktop.getByRole("button", { name: "Copied" }).isVisible(),
    true,
  );
  const secretCopyStatus = desktop.locator(".od-secret-reveal-copy-status");
  assert.equal(await secretCopyStatus.getAttribute("aria-live"), "polite");
  assert.equal(await secretCopyStatus.textContent(), "Copied");
  await desktop.getByRole("button", { name: "Replace secret" }).click();
  assert.equal(
    await desktop.getByRole("button", { name: "Copy secret" }).isVisible(),
    true,
  );
  assert.equal(
    await desktop.getByRole("status", { name: "Service key" }).textContent(),
    "replacement-secret-value",
  );
  await desktop.getByRole("button", { name: "I stored the secret" }).click();
  assert.equal(
    await desktop.getByRole("heading", { name: "Store this key now" }).count(),
    0,
  );

  const desktopAxe = await new AxeBuilder({ page: desktop }).analyze();
  assert.deepEqual(desktopAxe.violations, []);
  assert.deepEqual(desktopErrors, []);
  await desktopContext.close();

  const phoneContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const phone = await phoneContext.newPage();
  const phoneErrors = await loadFixture(phone);
  await phone.getByRole("button", { name: "Mount YAML editor" }).click();
  const phoneYamlPanel = phone.getByRole("region", {
    name: "YAML editor panel",
  });
  const phoneYamlTextbox = phone.getByRole("textbox", {
    name: "Ontology YAML",
  });
  await phoneYamlTextbox.focus();
  const phoneYamlBounds = await phoneYamlPanel.evaluate((panel) => {
    const editor = panel.querySelector(".od-yaml-editor");
    if (!(editor instanceof HTMLElement)) return null;
    return {
      editorLeft: editor.getBoundingClientRect().left,
      editorRight: editor.getBoundingClientRect().right,
      panelRight: panel.getBoundingClientRect().right,
      viewportWidth: window.innerWidth,
    };
  });
  assert.ok(phoneYamlBounds, "The phone YAML editor must be visible.");
  assert.equal(
    phoneYamlBounds.panelRight <= phoneYamlBounds.viewportWidth &&
      phoneYamlBounds.editorLeft >= 0 &&
      phoneYamlBounds.editorRight <= phoneYamlBounds.viewportWidth,
    true,
    "The YAML editor must stay in a phone-width sheet.",
  );
  const phoneAsyncCombobox = phone.getByRole("combobox", {
    name: "Asynchronous service",
    exact: true,
  });
  await phoneAsyncCombobox.focus();
  await phone.getByRole("option", { name: "Alpha service" }).waitFor();
  const phoneAsyncBounds = await phone
    .locator(".od-async-searchable-select")
    .first()
    .evaluate((root) => {
      const popover = root.querySelector(".od-async-searchable-select-popover");
      if (!(popover instanceof HTMLElement)) return null;
      return {
        popoverRight: popover.getBoundingClientRect().right,
        popoverWidth: popover.getBoundingClientRect().width,
        rootWidth: root.getBoundingClientRect().width,
        viewportWidth: window.innerWidth,
      };
    });
  assert.ok(phoneAsyncBounds, "The phone selector popover must be visible.");
  assert.equal(
    phoneAsyncBounds.popoverRight <= phoneAsyncBounds.viewportWidth,
    true,
    "The phone selector must stay in the viewport.",
  );
  assert.equal(
    Math.abs(phoneAsyncBounds.popoverWidth - phoneAsyncBounds.rootWidth) < 2,
    true,
    "The phone selector popover must use its field width.",
  );
  const phoneControlledSection = phone.getByRole("group", {
    name: "Controlled fields",
  });
  const sectionWidth = await phoneControlledSection.evaluate(
    (section) => section.getBoundingClientRect().width,
  );
  const fieldWidths = await phoneControlledSection
    .locator(".od-form-section-fields > *")
    .evaluateAll((fields) =>
      fields.map((field) => field.getBoundingClientRect().width),
    );
  assert.equal(
    fieldWidths.every((width) => Math.abs(width - sectionWidth + 32) < 3),
    true,
    "Phone form controls must use one column inside the section padding.",
  );
  await phone.keyboard.press("Escape");
  await phone.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  assert.equal(
    await phone.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth,
    ),
    true,
    "The form page must not add horizontal overflow at 200-percent text.",
  );
  const textZoomCombobox = phone.getByRole("combobox", {
    name: "Asynchronous service",
    exact: true,
  });
  await textZoomCombobox.scrollIntoViewIfNeeded();
  await textZoomCombobox.focus();
  await phone.keyboard.press("ArrowDown");
  await phone.getByRole("option", { name: "Alpha service" }).waitFor();
  await phone.keyboard.press("ArrowDown");
  await phone.keyboard.press("Enter");
  assert.equal(
    await phone
      .getByRole("status", { name: "Selected asynchronous service" })
      .textContent(),
    "beta-service",
    "The asynchronous selector must stay keyboard usable at 200-percent text.",
  );
  const textZoomYamlAction = phone.getByRole("button", {
    name: "Focus YAML editor",
  });
  await textZoomYamlAction.scrollIntoViewIfNeeded();
  await textZoomYamlAction.click();
  assert.equal(
    await phoneYamlTextbox.evaluate(
      (element) => element === document.activeElement,
    ),
    true,
    "The YAML editor action must stay pointer usable at 200-percent text.",
  );
  const textZoomContinue = phone.getByRole("button", { name: "Continue" });
  await textZoomContinue.scrollIntoViewIfNeeded();
  const textZoomContinueBounds = await textZoomContinue.boundingBox();
  assert.ok(textZoomContinueBounds);
  assert.equal(
    textZoomContinueBounds.x >= 0 &&
      textZoomContinueBounds.x + textZoomContinueBounds.width <= 390,
    true,
    "Form actions must stay inside the phone viewport at 200-percent text.",
  );
  await textZoomContinue.focus();
  assert.equal(
    await textZoomContinue.evaluate(
      (element) => element === document.activeElement,
    ),
    true,
    "A form action must stay keyboard reachable at 200-percent text.",
  );
  assert.equal(
    await phoneYamlTextbox.getAttribute("tabindex"),
    "0",
    "The scrollable YAML document must stay in the phone tab order.",
  );
  const phoneAxe = await new AxeBuilder({ page: phone }).analyze();
  assert.deepEqual(phoneAxe.violations, []);
  assert.deepEqual(phoneErrors, []);
  await phoneContext.close();
} finally {
  await browser.close();
}
