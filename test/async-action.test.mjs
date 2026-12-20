import { strict as assert } from "node:assert";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FormDialog, useAsyncAction } from "../dist/index.js";

test("useAsyncAction starts idle with no failure", () => {
  let snapshot;
  function Probe() {
    snapshot = useAsyncAction(() => "Failed");
    return React.createElement(
      "output",
      null,
      `${String(snapshot.pending)}:${String(snapshot.failure)}`,
    );
  }
  const markup = renderToStaticMarkup(React.createElement(Probe));
  assert.equal(markup, "<output>false:null</output>");
  assert.equal(snapshot.pending, false);
  assert.equal(snapshot.failure, null);
  assert.equal(typeof snapshot.run, "function");
  assert.equal(typeof snapshot.reset, "function");
});

test("FormDialog defaults to narrow size and primary submit variant", () => {
  const markup = renderToStaticMarkup(
    React.createElement(
      FormDialog,
      {
        open: true,
        title: "Rename channel",
        submitLabel: "Save",
        onSubmit: async () => {},
        onClose: () => {},
        errorMessage: () => null,
      },
      React.createElement("input", { "aria-label": "Name" }),
    ),
  );
  assert.match(markup, /<dialog[^>]*data-size="narrow"/);
  assert.match(
    markup,
    /<button[^>]*class="od-button od-button-primary"[^>]*type="submit"[^>]*>Save<\/button>/,
  );
  assert.match(
    markup,
    /<button[^>]*class="od-button od-button-secondary"[^>]*type="button"[^>]*>Cancel<\/button>/,
  );
});

test("FormDialog forwards submitVariant and size to Button and Dialog", () => {
  for (const [submitVariant, size] of [
    ["danger", "default"],
    ["secondary", "wide"],
  ]) {
    const markup = renderToStaticMarkup(
      React.createElement(
        FormDialog,
        {
          open: true,
          title: "Reject post",
          submitLabel: "Reject",
          submitVariant,
          size,
          onSubmit: async () => {},
          onClose: () => {},
          errorMessage: () => null,
        },
        React.createElement("textarea", { "aria-label": "Reason" }),
      ),
    );
    assert.match(markup, new RegExp(`<dialog[^>]*data-size="${size}"`));
    assert.match(
      markup,
      new RegExp(
        `<button[^>]*class="od-button od-button-${submitVariant}"[^>]*type="submit"[^>]*>Reject</button>`,
      ),
    );
  }
});
