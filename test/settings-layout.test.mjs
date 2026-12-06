import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SettingsLayout } from "../dist/index.js";

const groups = [
  {
    id: "workspace",
    label: "Workspace",
    items: [
      { id: "general", label: "General", href: "/settings", icon: null },
      {
        id: "workspace-alerts",
        label: "Notifications",
        href: "/settings/notifications",
        icon: null,
      },
    ],
  },
  {
    id: "account",
    label: "Account",
    items: [
      {
        id: "account-alerts",
        label: "Notifications",
        href: "/settings/account/notifications",
        icon: null,
      },
    ],
  },
];

function render(current, title) {
  return renderToStaticMarkup(
    React.createElement(
      SettingsLayout,
      { className: "host", current, groups, label: "Settings", title },
      React.createElement("p", null, "Section"),
    ),
  );
}

test("SettingsLayout names the navigation and each group of links", () => {
  const markup = render("general");
  assert.match(markup, /^<div class="od-settings-layout host">/);
  assert.match(markup, /<nav aria-label="Settings"/);
  const headings = [
    ...markup.matchAll(/<span class="[^"]*" id="([^"]+)">([^<]+)<\/span>/g),
  ];
  assert.deepEqual(
    headings.map((match) => match[2]),
    ["Workspace", "Account"],
  );
  for (const [, id] of headings)
    assert.match(markup, new RegExp(`<ul aria-labelledby="${id}">`));
  assert.match(
    markup,
    /<div class="od-settings-content"><p>Section<\/p><\/div>/,
  );
});

test("SettingsLayout marks only the link of the open section", () => {
  const markup = render("account-alerts");
  const current = [
    ...markup.matchAll(/<a aria-current="page"[^>]*href="([^"]+)"/g),
  ];
  assert.deepEqual(
    current.map((match) => match[1]),
    ["/settings/account/notifications"],
  );
  assert.equal(markup.match(/<a /g)?.length, 3);
});

test("SettingsLayout puts an optional page title above the navigation", () => {
  assert.doesNotMatch(render("general"), /<h1/);
  assert.match(
    render("general", "Settings"),
    /<div class="od-settings-aside"><h1 class="od-settings-title">Settings<\/h1><nav /,
  );
});

test("SettingsLayout supports wide content width", () => {
  const markup = renderToStaticMarkup(
    React.createElement(
      SettingsLayout,
      {
        contentWidth: "wide",
        current: "general",
        groups,
        label: "Settings",
      },
      React.createElement("p", null, "Wide"),
    ),
  );
  assert.match(
    markup,
    /<div class="od-settings-content" data-width="wide"><p>Wide<\/p><\/div>/,
  );
});
