import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ProviderSignInButton } from "../dist/index.js";

test("ProviderSignInButton is a link with the label and a decorative mark", () => {
  const html = renderToStaticMarkup(
    React.createElement(
      ProviderSignInButton,
      {
        provider: "google",
        href: "/api/auth/google/start?next=%2F",
        className: "host-sign-in",
      },
      "Continue with Google",
    ),
  );
  assert.match(html, /^<a /);
  assert.match(html, /href="\/api\/auth\/google\/start\?next=%2F"/);
  assert.match(
    html,
    /class="od-button od-button-secondary od-provider-sign-in host-sign-in"/,
  );
  assert.match(html, /data-provider="google"/);
  assert.match(
    html,
    /<svg aria-hidden="true" class="od-provider-sign-in-mark"/,
  );
  for (const colour of ["#4285F4", "#34A853", "#FBBC05", "#EA4335"]) {
    assert.match(html, new RegExp(`fill="${colour}"`));
  }
  assert.match(html, /Continue with Google<\/a>$/);
  assert.doesNotMatch(html, /aria-busy|aria-disabled|data-loading/);
});
