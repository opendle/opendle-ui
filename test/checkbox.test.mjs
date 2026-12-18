import { strict as assert } from "node:assert";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Checkbox } from "../dist/index.js";

test("a checkbox renders a native checkbox and keeps the host attributes", () => {
  const markup = renderToStaticMarkup(
    React.createElement(Checkbox, {
      "aria-label": "Night scenes",
      checked: true,
      className: "host-check",
      indeterminate: true,
      onChange() {},
    }),
  );
  assert.match(
    markup,
    /<input(?=[^>]*aria-label="Night scenes")(?=[^>]*class="host-check")(?=[^>]*type="checkbox")(?=[^>]*checked="")/,
  );
  assert.doesNotMatch(markup, /indeterminate/);
});
