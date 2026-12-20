import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MetricTile, Section, StackedBarChart } from "../dist/index.js";

test("MetricTile renders a stretched link when href is given", () => {
  const plain = renderToStaticMarkup(
    React.createElement(MetricTile, { label: "Views", value: "1.2K" }),
  );
  assert.doesNotMatch(plain, /od-metric-link/);
  assert.doesNotMatch(plain, /data-interactive/);

  const linked = renderToStaticMarkup(
    React.createElement(MetricTile, {
      href: "/analytics/metrics/views",
      label: "Views",
      value: "1.2K",
    }),
  );
  assert.match(linked, /data-interactive="true"/);
  assert.match(
    linked,
    /<a class="od-metric-link" href="\/analytics\/metrics\/views">/,
  );
  assert.match(linked, /od-metric-chevron/);
});

test("Section links its heading when titleHref is given", () => {
  const plain = renderToStaticMarkup(
    React.createElement(Section, { title: "Likes" }, "Body"),
  );
  assert.doesNotMatch(plain, /od-section-link/);

  const linked = renderToStaticMarkup(
    React.createElement(
      Section,
      { title: "Likes", titleHref: "/analytics/metrics/likes" },
      "Body",
    ),
  );
  assert.match(
    linked,
    /<a class="od-section-link" href="\/analytics\/metrics\/likes">/,
  );
  assert.match(linked, /od-section-link-icon/);
});

test("StackedBarChart supports negative bars and unstacked lines", () => {
  const diverging = renderToStaticMarkup(
    React.createElement(StackedBarChart, {
      days: ["2026-12-01", "2026-12-02", "2026-12-03"],
      label: "Daily additions",
      series: [
        { id: "a", label: "Channel A", slot: 0, values: [5, -3, 2] },
        { id: "b", label: "Channel B", slot: 1, values: [2, -1, 0] },
      ],
      variant: "bar",
    }),
  );
  assert.equal(diverging.match(/class="od-chart-bar"/g)?.length, 5);
  assert.equal(diverging.match(/class="od-chart-axis"/g)?.length, 1);

  const lines = renderToStaticMarkup(
    React.createElement(StackedBarChart, {
      days: ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"],
      label: "Engagement rate",
      series: [
        { id: "a", label: "All", slot: 0, values: [0.05, 0.08, null, 0.04] },
      ],
      variant: "line",
    }),
  );
  assert.equal(lines.match(/class="od-chart-line"/g)?.length, 1);
  assert.equal(lines.match(/class="od-chart-point"/g)?.length, 1);
});
