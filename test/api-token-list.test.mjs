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
