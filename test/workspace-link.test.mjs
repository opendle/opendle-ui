import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WorkspaceLinkGate, workspaceLink } from "../dist/index.js";

test("workspaceLink puts the workspace before the fragment", () => {
  assert.equal(workspaceLink("/posts", "w1"), "/posts?workspace=w1");
  assert.equal(
    workspaceLink("/review?open=p1&q=a%20b#note", "w 1"),
    "/review?open=p1&q=a%20b&workspace=w%201#note",
  );
  assert.equal(workspaceLink("/posts?", "w1"), "/posts?workspace=w1");
  assert.equal(workspaceLink("/a?workspace=w2#x", "w1"), "/a?workspace=w2#x");
  assert.throws(() => workspaceLink("/a", ""), /workspace ID/);
});

function gate(location, workspaceIds = ["w1", "w2"]) {
  return renderToStaticMarkup(
    React.createElement(
      WorkspaceLinkGate,
      {
        currentWorkspaceId: "w1",
        location,
        select: async () => {},
        workspaceIds,
      },
      React.createElement("p", null, "App"),
    ),
  );
}

test("WorkspaceLinkGate waits for a workspace of the user", () => {
  assert.match(gate("/posts?show=all#top"), /<p>App<\/p>/);
  const opening = gate("/posts?show=all&workspace=w2#top");
  assert.doesNotMatch(opening, /App/);
  assert.match(opening, /aria-label="Opening workspace"/);
  assert.doesNotMatch(gate("/posts?workspace=w1"), /App/);
});

test("WorkspaceLinkGate refuses a workspace of another user", () => {
  const refused = gate("/posts?workspace=w3");
  assert.doesNotMatch(refused, /App/);
  assert.match(refused, /<h1[^>]*>No access to this workspace<\/h1>/);
  assert.match(refused, />Continue<\/button>/);
});
