import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Dialog, QuickSwitcher } from "../dist/index.js";

const render = (type, props, ...children) =>
  renderToStaticMarkup(React.createElement(type, props, ...children));

test("a bare Dialog has no header or close button and keeps its name", () => {
  const markup = render(
    Dialog,
    { appearance: "bare", open: true, title: "Find", onClose: () => {} },
    "Body",
  );
  assert.doesNotMatch(markup, /od-dialog-header|<button/);
  assert.match(markup, /data-appearance="bare"/);
  assert.match(
    markup,
    /aria-labelledby="([^"]+)".*<h2 class="od-visually-hidden" id="\1">Find<\/h2>Body/,
  );
});

test("QuickSwitcher shows sections of links and hides empty sections", () => {
  const markup = render(QuickSwitcher, {
    open: true,
    label: "Search",
    query: "har",
    onQueryChange: () => {},
    onSearch: () => {},
    onSelect: () => {},
    onClose: () => {},
    sections: [
      {
        id: "projects",
        label: "Projects",
        items: [
          {
            id: "p1",
            label: "Harbour",
            description: "Short film",
            meta: "Project",
            href: "/projects/p1",
          },
        ],
      },
      { id: "assets", label: "Assets", items: [] },
    ],
  });
  assert.match(
    markup,
    /type="search"[^>]*value="har"|value="har"[^>]*type="search"/,
  );
  assert.match(markup, /<h3[^>]*>Projects<\/h3>/);
  assert.doesNotMatch(markup, /Assets/);
  assert.match(
    markup,
    /<a class="od-quick-switcher-option"[^>]*href="\/projects\/p1"/,
  );
  assert.match(
    markup,
    /<span aria-hidden="true" class="od-quick-switcher-picture">H<\/span>/,
  );
});

test("QuickSwitcher shows the empty state only when nothing loads", () => {
  const props = {
    open: true,
    label: "Search",
    query: "x",
    onQueryChange: () => {},
    onSearch: () => {},
    onSelect: () => {},
    onClose: () => {},
    sections: [],
    empty: React.createElement("p", null, "Nothing"),
  };
  assert.match(render(QuickSwitcher, props), /<p>Nothing<\/p>/);
  const loading = render(QuickSwitcher, { ...props, loading: true });
  assert.doesNotMatch(loading, /Nothing/);
  assert.match(loading, /aria-label="Searching"/);
});

test("QuickSwitcher columns show an empty section label beside results", () => {
  const markup = render(QuickSwitcher, {
    open: true,
    label: "Search",
    layout: "columns",
    query: "pier",
    onQueryChange: () => {},
    onSearch: () => {},
    onSelect: () => {},
    onClose: () => {},
    sections: [
      { id: "projects", label: "Projects", items: [], emptyLabel: "None" },
      {
        id: "assets",
        label: "Assets",
        items: [{ id: "a1", label: "Pier", href: "/assets/a1" }],
      },
    ],
  });
  assert.match(markup, /<dialog[^>]*data-layout="columns"/);
  assert.match(
    markup,
    /<h3[^>]*>Projects<\/h3><p class="od-quick-switcher-section-empty">None<\/p>/,
  );
  assert.match(markup, /<h3[^>]*>Assets<\/h3><ul>/);
});
