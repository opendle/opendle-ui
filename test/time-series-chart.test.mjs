import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TimeSeriesChart, chartRangeTicks } from "../dist/index.js";

test("range ticks are round and cover the values", () => {
  assert.deepEqual(chartRangeTicks(43, 81), [40, 50, 60, 70, 80, 90]);
  assert.deepEqual(chartRangeTicks(5, 5), [4, 4.5, 5, 5.5, 6]);
});

test("TimeSeriesChart breaks a line at a gap and labels a limit", () => {
  const minute = 60_000;
  const markup = renderToStaticMarkup(
    React.createElement(TimeSeriesChart, {
      label: "Memory",
      times: [0, minute, 2 * minute, 30 * minute, 31 * minute],
      maxGap: 5 * minute,
      formatValue: (value) => `${String(value)} GB`,
      series: [
        { id: "ram", label: "RAM", slot: 0, values: [10, 12, null, 14, 13] },
        {
          id: "total",
          label: "Total",
          slot: 0,
          kind: "reference",
          values: [40, 40, 40, 40, 40],
        },
      ],
    }),
  );
  // Two parts: before the missing value and after the long gap.
  assert.equal(markup.match(/class="od-chart-area"/g).length, 2);
  assert.match(markup, /class="od-chart-reference-label"[^>]*>Total 40 GB</);
  assert.match(
    markup,
    /<th scope="row">RAM<\/th><td>13 GB<\/td><td>10 GB<\/td><td>14 GB<\/td>/,
  );
});
