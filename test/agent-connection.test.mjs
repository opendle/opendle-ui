import { strict as assert } from "node:assert";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import {
  ApiTokenList,
  AuthorizationConsent,
  CodeSnippet,
  McpConnectGuide,
  mcpClientGuides,
  mcpClientIds,
  mcpTokenVariable,
} from "../dist/index.js";

const serverUrl = "https://app.example.test/mcp";
const options = {
  otherName: "Other",
  productName: "Example",
  serverName: "example",
  serverUrl,
  token: "<API token>",
  tokenVariable: "EXAMPLE_API_KEY",
};

function codes(steps) {
  return (steps ?? []).flatMap((step) =>
    step.code === undefined ? [] : [step.code.value],
  );
}

test("each client guide has unique steps and the server URL", () => {
  const guides = mcpClientGuides(options);
  assert.deepEqual(
    guides.map((guide) => guide.id),
    [...mcpClientIds],
  );
  for (const guide of guides) {
    for (const steps of [guide.signIn, guide.token ?? []]) {
      const ids = steps.map((step) => step.id);
      assert.equal(new Set(ids).size, ids.length, guide.id);
    }
    const text = JSON.stringify([
      codes(guide.signIn),
      guide.signIn.map((step) => step.link?.href ?? ""),
    ]);
    assert.ok(
      text.includes(serverUrl) ||
        text.includes(encodeURIComponent(serverUrl)) ||
        text.includes(encodeURIComponent(encodeURIComponent(serverUrl))) ||
        text.includes(btoa(JSON.stringify({ url: serverUrl }))),
      guide.id,
    );
  }
  const byId = Object.fromEntries(guides.map((guide) => [guide.id, guide]));
  assert.equal(byId.claude.token, null);
  assert.equal(byId.chatgpt.token, null);
  assert.deepEqual(codes(byId["claude-code"].signIn), [
    `claude mcp add --transport http --scope user example ${serverUrl}`,
  ]);
  assert.deepEqual(codes(byId["claude-code"].token), [
    `claude mcp add --transport http --scope user example ${serverUrl} --header "Authorization: Bearer <API token>"`,
  ]);
  assert.deepEqual(codes(byId.codex.token), [
    'export EXAMPLE_API_KEY="<API token>"',
    `codex mcp add example --url ${serverUrl} --bearer-token-env-var EXAMPLE_API_KEY`,
  ]);
  assert.equal(
    byId.claude.signIn[0].link.href,
    `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Example&connectorUrl=${encodeURIComponent(serverUrl)}`,
  );
  const vscode = new URL(byId.vscode.signIn[0].link.href);
  assert.equal(vscode.host, "vscode.dev");
  const install = vscode.searchParams.get("url");
  assert.ok(install.startsWith("vscode:mcp/install?"));
  assert.deepEqual(
    JSON.parse(decodeURIComponent(install.slice("vscode:mcp/install?".length))),
    { name: "example", type: "http", url: serverUrl },
  );
  const cursor = new URL(byId.cursor.signIn[0].link.href);
  assert.equal(cursor.protocol, "cursor:");
  assert.deepEqual(JSON.parse(atob(cursor.searchParams.get("config"))), {
    url: serverUrl,
  });
  assert.deepEqual(JSON.parse(codes(byId.antigravity.token)[0]), {
    mcpServers: {
      example: {
        serverUrl,
        headers: { Authorization: "Bearer <API token>" },
      },
    },
  });
});

test("the token variable comes from the server key", () => {
  assert.equal(mcpTokenVariable("popster"), "POPSTER_API_KEY");
  assert.equal(mcpTokenVariable("my-server.v2"), "MY_SERVER_V2_API_KEY");
  assert.equal(mcpTokenVariable("--"), "MCP_API_KEY");
});

test("McpConnectGuide shows the URL, the clients and the first steps", () => {
  const markup = renderToStaticMarkup(
    React.createElement(McpConnectGuide, {
      productName: "Example",
      serverName: "example",
      serverUrl,
      clients: ["claude", "codex", "other"],
    }),
  );
  assert.match(markup, /<h2[^>]*>Connect an agent<\/h2>/);
  assert.equal((markup.match(/role="tab"/g) ?? []).length, 3);
  assert.match(markup, /aria-selected="true"[^>]*>.*Claude/);
  assert.match(markup, /target="_blank"/);
  assert.match(markup, />Sign-in only</);
  assert.match(markup, /<ol class="od-mcp-steps">/);
  assert.ok(markup.includes(`<code>${serverUrl}</code>`));
});

test("CodeSnippet marks a shell command and has a copy button", () => {
  const markup = renderToStaticMarkup(
    React.createElement(CodeSnippet, {
      caption: "~/.config/file.json",
      shell: true,
      value: "run --now",
    }),
  );
  assert.match(markup, /<figcaption>~\/.config\/file.json<\/figcaption>/);
  assert.match(markup, /<pre data-shell="true"><code>run --now<\/code>/);
  assert.match(markup, /aria-label="Copy"/);
});

test("AuthorizationConsent shows the client, the return host and the answers", () => {
  const markup = renderToStaticMarkup(
    React.createElement(
      AuthorizationConsent,
      {
        clientName: "agent",
        hostMark: React.createElement("svg"),
        onApprove: () => undefined,
        onDeny: () => undefined,
        pending: "approve",
        redirectHost: "client.example",
        title: "agent wants access",
      },
      React.createElement("p", null, "Choices"),
    ),
  );
  assert.match(markup, /<h1[^>]*>agent wants access<\/h1>/);
  assert.match(markup, /Returns to <strong>client.example<\/strong>/);
  assert.match(markup, /class="od-avatar"[^>]*>A</);
  assert.match(markup, /<div class="od-consent-choices"><p>Choices<\/p>/);
  assert.match(markup, /aria-busy="true"[^>]*>.*Approve/);
  assert.match(markup, /disabled=""[^>]*>Deny/);
});

test("ApiTokenList without onCreate lists access with its last use", () => {
  const markup = renderToStaticMarkup(
    React.createElement(ApiTokenList, {
      errorMessage: () => "An error occurred",
      itemIcon: React.createElement("i", { className: "agent-icon" }),
      items: [
        {
          id: "one",
          name: "Agent",
          createdAt: "2026-09-01T00:00:00Z",
          lastUsedAt: null,
        },
      ],
      onRevoke: async () => undefined,
    }),
  );
  assert.doesNotMatch(markup, /New token/);
  assert.match(markup, /class="agent-icon"/);
  assert.match(markup, /Not used yet/);
  const loading = renderToStaticMarkup(
    React.createElement(ApiTokenList, {
      errorMessage: () => "",
      items: [],
      loading: true,
      onRevoke: async () => undefined,
    }),
  );
  assert.match(loading, /<output aria-label="API tokens"/);
  assert.doesNotMatch(loading, /No tokens/);
});
