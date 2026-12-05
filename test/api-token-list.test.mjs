import { strict as assert } from "node:assert";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { ApiTokenList } from "../dist/index.js";

const props = {
  items: [
    {
      id: "token-id",
      name: "Publishing agent",
      createdAt: "2026-09-01T00:00:00Z",
      role: "admin",
      roleDetail: "Limited to Reader",
    },
  ],
  errorMessage: () => "An error occurred",
  onCreate: async () => "",
  onRevoke: async () => undefined,
};

test("ApiTokenList names the edit controls and shows a role limit", () => {
  const markup = renderToStaticMarkup(
    React.createElement(ApiTokenList, {
      ...props,
      onRename: async () => undefined,
      permissions: {
        defaultRole: "reader",
        roles: [
          { label: "Reader", value: "reader" },
          { label: "Admin", value: "admin", disabled: true },
        ],
        onChange: async () => undefined,
      },
    }),
  );
  assert.match(markup, /aria-label="Rename: Publishing agent"/);
  assert.match(markup, /aria-label="Role: Publishing agent"/);
  assert.match(markup, /<option disabled="" value="admin" selected="">Admin/);
  assert.match(markup, />Limited to Reader</);
});

test("ApiTokenList shows Revoke only with onRevoke", () => {
  const withRevoke = renderToStaticMarkup(
    React.createElement(ApiTokenList, props),
  );
  assert.match(withRevoke, /aria-label="Revoke: Publishing agent"/);
  const { onRevoke: _onRevoke, ...readOnly } = props;
  const without = renderToStaticMarkup(
    React.createElement(ApiTokenList, readOnly),
  );
  assert.doesNotMatch(without, /Revoke/);
});

test("ApiTokenList keeps the token name as text by default", () => {
  const markup = renderToStaticMarkup(
    React.createElement(ApiTokenList, {
      ...props,
      items: [
        {
          id: "token-id",
          name: "Agent",
          createdAt: "2026-09-01T00:00:00Z",
        },
      ],
    }),
  );
  assert.match(markup, /class="od-list-title">Agent<\/span>/);
  assert.doesNotMatch(markup, /<select|aria-label="Rename:/);
});

test("ApiTokenList shows a choice only for the roles that use it", () => {
  const choice = {
    id: "mode",
    label: "Publishing",
    options: [
      { label: "Review first", value: "review" },
      { label: "Publish directly", value: "direct" },
    ],
    defaultValue: "review",
    roles: ["writer", "admin"],
    onChange: async () => undefined,
  };
  const markup = renderToStaticMarkup(
    React.createElement(ApiTokenList, {
      ...props,
      choices: [choice],
      items: [
        {
          ...props.items[0],
          id: "a",
          name: "Writer agent",
          role: "writer",
          choices: { mode: "direct" },
        },
        {
          ...props.items[0],
          id: "b",
          name: "Reader agent",
          role: "reader",
          choices: { mode: "review" },
        },
      ],
    }),
  );
  assert.match(markup, /aria-label="Publishing: Writer agent"/);
  assert.match(markup, /<option value="direct" selected="">Publish directly/);
  assert.doesNotMatch(markup, /aria-label="Publishing: Reader agent"/);
});
