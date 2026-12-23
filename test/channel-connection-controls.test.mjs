import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { rowActions } from "../dist/components/channelRowActions.js";
import { ChannelList, channelListLabels, TextControl } from "../dist/index.js";

test("TextControl masks a secret and keeps its label, value and validation", () => {
  const render = (type) =>
    renderToStaticMarkup(
      React.createElement(TextControl, {
        id: "key",
        label: "API key",
        type,
        value: "test-secret",
        onChange: () => {},
        required: true,
        error: "Invalid key",
        autoComplete: "off",
      }),
    );
  const secret = render("password");
  assert.match(secret, /type="password"/);
  assert.match(secret, /value="test-secret"/);
  assert.match(secret, /<label[^>]*for="key"[^>]*>API key<\/label>/);
  assert.match(secret, /aria-invalid="true"/);
  assert.match(secret, /autoComplete="off"/);
  assert.match(secret, /required=""/);
  assert.match(render(undefined), /type="text"/);
});

test("ChannelList connect dialog shows an optional network description", () => {
  const html = renderToStaticMarkup(
    React.createElement(ChannelList, {
      connectOpen: true,
      errorMessage: () => null,
      items: [],
      networks: [
        {
          network: "instagram",
          label: "Instagram",
          description: "Business or Creator account linked to a Facebook Page",
          href: "/oauth/instagram/start",
        },
        {
          network: "bluesky",
          label: "Bluesky",
        },
      ],
      onDisconnect: async () => {},
      onPasswordConnect: async () => {},
      onPasswordReconnect: async () => {},
      onRename: async () => {},
      onSwitchChange: async () => {},
      onTagsChange: async () => {},
    }),
  );
  assert.match(
    html,
    /od-connect-option-description[^>]*>Business or Creator account linked to a Facebook Page</,
  );
  assert.equal((html.match(/od-connect-option-description/g) ?? []).length, 1);
});

test("ChannelList shows each channel with its picture and network badge", () => {
  const html = renderToStaticMarkup(
    React.createElement(ChannelList, {
      errorMessage: () => null,
      items: [
        {
          id: "c1",
          network: "instagram",
          name: "Studio",
          handle: "@studio",
          avatarUrl: "/studio.jpg",
          tags: [],
          needsReconnect: false,
          switches: [],
        },
      ],
      networks: [],
      onDisconnect: async () => {},
      onPasswordConnect: async () => {},
      onRename: async () => {},
      onSwitchChange: async () => {},
      onTagsChange: async () => {},
    }),
  );
  assert.match(
    html,
    /<span class="od-channel-avatar od-channel-mark" data-size="large">/,
  );
  assert.match(html, /<img alt="" src="\/studio.jpg"\/>/);
  assert.match(html, /data-badge="true" data-network="instagram"/);
});

test("ChannelList connect dialog takes two entries of one network", () => {
  const html = renderToStaticMarkup(
    React.createElement(ChannelList, {
      connectOpen: true,
      errorMessage: () => null,
      items: [],
      networks: [
        {
          id: "tiktok-business",
          network: "tiktok",
          label: "TikTok Business",
          description: "Second authorization",
          href: "/oauth/tiktok/start?provider=business",
        },
        {
          network: "tiktok",
          label: "TikTok",
          description: "First authorization",
          href: "/oauth/tiktok/start",
        },
      ],
      onDisconnect: async () => {},
      onPasswordConnect: async () => {},
      onRename: async () => {},
      onSwitchChange: async () => {},
      onTagsChange: async () => {},
    }),
  );
  assert.equal((html.match(/role="option"/g) ?? []).length, 2);
  assert.ok(
    html.indexOf("First authorization") < html.indexOf("Second authorization"),
  );
});

test("a channel menu shows the host actions between reconnect and disconnect", () => {
  const item = {
    id: "account",
    network: "tiktok",
    name: "Music",
    handle: "@music",
    tags: [],
    switches: [],
    needsReconnect: false,
  };
  const ids = (channel, reconnect) =>
    rowActions(channel, channelListLabels, reconnect, () => {}).map(
      ({ id }) => id,
    );
  assert.deepEqual(ids(item, null), ["disconnect"]);
  assert.deepEqual(
    ids(
      { ...item, actions: [{ id: "inbox", label: "Read comments" }] },
      { href: "/connect" },
    ),
    ["reconnect", "inbox", "disconnect"],
  );
});
