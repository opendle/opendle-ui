import { strict as assert } from "node:assert";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FilterChip } from "../dist/index.js";

test("a filter chip shows its value and a named remove button", () => {
  const markup = renderToStaticMarkup(
    React.createElement(FilterChip, {
      icon: "calendar",
      removeLabel: "Show all days",
      onRemove() {},
      children: "12 – 17 Dec",
    }),
  );
  assert.match(markup, /class="od-filter-chip"/);
  assert.match(
    markup,
    /<span class="od-filter-chip-label">12 – 17 Dec<\/span>/,
  );
  assert.match(
    markup,
    /<button(?=[^>]*aria-label="Show all days")(?=[^>]*type="button")/,
  );
});
