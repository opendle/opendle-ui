import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { IconButton, PostDetailDialog } from "../dist/index.js";

const target = (id, state, extra = {}) => ({
  id,
  network: "youtube",
  name: "YouTube",
  state,
  text: "Out now",
  when: "Thursday 12 November, 18:30",
  ...extra,
});

test("PostDetailDialog shows the warning of a sent post, not of a failed one", () => {
  const markup = renderToStaticMarkup(
    React.createElement(PostDetailDialog, {
      open: true,
      onClose: () => undefined,
      errorMessage: () => "Failed",
      title: "Take Me With You",
      targets: [
        target("p1", "published", { warning: "Thumbnail not set" }),
        target("p2", "failed", { error: "Board not found", warning: "Hidden" }),
      ],
    }),
  );
  assert.match(
    markup,
    /<p class="od-post-detail-target-warning">Thumbnail not set<\/p>/,
  );
  assert.doesNotMatch(markup, /Hidden/);
});

test("PostDetailDialog shows each channel with its picture and network badge", () => {
  const markup = renderToStaticMarkup(
    React.createElement(PostDetailDialog, {
      open: true,
      onClose: () => undefined,
      errorMessage: () => "Failed",
      title: "Take Me With You",
      targets: [
        target("p1", "scheduled", {
          name: "Studio",
          avatarUrl: "/studio.jpg",
        }),
      ],
    }),
  );
  assert.match(
    markup,
    /<li class="od-post-detail-target" data-state="scheduled"><span class="od-channel-avatar">/,
  );
  assert.match(markup, /<img alt="" src="\/studio.jpg"\/>/);
  assert.match(markup, /data-badge="true" data-network="youtube"/);
});

test("PostDetailDialog shows the actions of a channel before its time button", () => {
  const markup = renderToStaticMarkup(
    React.createElement(PostDetailDialog, {
      open: true,
      onClose: () => undefined,
      onReschedule: () => undefined,
      errorMessage: () => "Failed",
      title: "Take Me With You",
      targets: [
        target("p1", "scheduled", {
          canReschedule: true,
          actions: React.createElement(IconButton, {
            icon: null,
            label: "Send to YouTube now",
          }),
        }),
        target("p2", "transferred", {
          url: "https://studio.example/p2",
          urlLabel: "YouTube Studio",
        }),
        target("p3", "published", { url: "https://video.example/p3" }),
      ],
    }),
  );
  assert.match(
    markup,
    /od-post-detail-target-actions"><button aria-label="Send to YouTube now".*aria-label="Change date and time/s,
  );
  assert.match(
    markup,
    /href="https:\/\/studio.example\/p2"[^>]*>YouTube Studio</,
  );
  assert.match(markup, /href="https:\/\/video.example\/p3"[^>]*>Open</);
});
