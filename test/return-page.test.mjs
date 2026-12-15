import assert from "node:assert/strict";
import test from "node:test";
import { restoreReturnPage, saveReturnPage } from "../dist/index.js";

function browser(pathname, search, hash) {
  const items = new Map();
  const window = {
    location: { pathname, search, hash },
    history: { state: null, replaced: null },
    sessionStorage: {
      getItem: (key) => items.get(key) ?? null,
      setItem: (key, value) => items.set(key, value),
      removeItem: (key) => items.delete(key),
    },
  };
  window.history.replaceState = (_state, _title, url) => {
    window.history.replaced = url;
  };
  globalThis.window = window;
  return window;
}

test("the page of a sign-in opens again after the return", () => {
  const page = browser("/posts/list", "?show=planned&workspace=w2", "");
  saveReturnPage();
  page.location = { pathname: "/", search: "", hash: "#sign-in=ok" };
  assert.equal(restoreReturnPage(), "/posts/list?show=planned&workspace=w2");
  assert.equal(
    page.history.replaced,
    "/posts/list?show=planned&workspace=w2#sign-in=ok",
  );
  assert.equal(restoreReturnPage(), null);
});

test("only a local path opens again", () => {
  for (const kept of ["//evil.test/a", "https://evil.test/", "/\\evil.test"]) {
    const page = browser("/", "", "");
    page.sessionStorage.setItem("opendle.returnPage", kept);
    assert.equal(restoreReturnPage(), null);
    assert.equal(page.history.replaced, null);
  }
});
