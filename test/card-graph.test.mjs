import { strict as assert } from "node:assert";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  CARD_GRAPH_DEFAULT_WIDTH,
  CardGraph,
  cardGraphEdgeGeometry,
  estimateCardGraphMetrics,
  layoutCardGraph,
} from "../dist/index.js";

test("layoutCardGraph places every node once without bounding-box overlap", () => {
  const nodes = [
    {
      id: "artist-1",
      hasMedia: true,
      hasSubtitle: true,
      items: [{ id: "sg-day" }, { id: "sg-night" }],
    },
    { id: "prop-1", hasMedia: true, hasSubtitle: true },
    { id: "place-1", hasMedia: true, items: [{ id: "sg-stage" }] },
    { id: "solo-1", hasMedia: false },
  ];
  const edges = [
    {
      id: "e1",
      sourceNodeId: "prop-1",
      targetNodeId: "artist-1",
      targetItemId: "sg-day",
    },
    {
      id: "e2",
      sourceNodeId: "artist-1",
      sourceItemId: "sg-day",
      targetNodeId: "artist-1",
      targetItemId: "sg-night",
    },
    {
      id: "e3",
      sourceNodeId: "artist-1",
      targetNodeId: "place-1",
      targetItemId: "sg-stage",
    },
  ];
  const layout = layoutCardGraph(nodes, edges);
  assert.deepEqual(Object.keys(layout.positions).sort(), [
    "artist-1",
    "place-1",
    "prop-1",
    "solo-1",
  ]);
  for (let i = 0; i < nodes.length; i += 1) {
    const a = nodes[i];
    const posA = layout.positions[a.id];
    const sizeA = layout.sizes[a.id];
    for (let j = i + 1; j < nodes.length; j += 1) {
      const b = nodes[j];
      const posB = layout.positions[b.id];
      const sizeB = layout.sizes[b.id];
      const overlapX =
        posA.x < posB.x + sizeB.width && posA.x + sizeA.width > posB.x;
      const overlapY =
        posA.y < posB.y + sizeB.height && posA.y + sizeA.height > posB.y;
      assert.equal(
        overlapX && overlapY,
        false,
        `Nodes ${a.id} and ${b.id} overlap`,
      );
    }
  }
});

test("layoutCardGraph keeps linked cards compact without sprawling apart", () => {
  const nodes = [
    {
      id: "hub",
      hasMedia: true,
      hasSubtitle: true,
      items: [{ id: "sg-1" }, { id: "sg-2" }],
    },
    { id: "n1", hasMedia: true },
    { id: "n2", hasMedia: true },
    { id: "n3", hasMedia: true },
    { id: "n4", hasMedia: true },
  ];
  const edges = [
    { id: "e1", sourceNodeId: "hub", targetNodeId: "n1" },
    { id: "e2", sourceNodeId: "hub", targetNodeId: "n2" },
    { id: "e3", sourceNodeId: "hub", targetNodeId: "n3" },
    { id: "e4", sourceNodeId: "hub", targetNodeId: "n4" },
  ];
  const layout = layoutCardGraph(nodes, edges);
  for (const edge of edges) {
    const a = layout.positions[edge.sourceNodeId];
    const sa = layout.sizes[edge.sourceNodeId];
    const b = layout.positions[edge.targetNodeId];
    const sb = layout.sizes[edge.targetNodeId];
    const gapX = Math.max(0, b.x - (a.x + sa.width), a.x - (b.x + sb.width));
    const gapY = Math.max(0, b.y - (a.y + sa.height), a.y - (b.y + sb.height));
    const edgeGap = Math.hypot(gapX, gapY);
    assert.ok(
      edgeGap >= 30 && edgeGap <= 150,
      `Expected compact edge gap (30..150px) for ${edge.id}, got ${edgeGap}`,
    );
  }
});

test("layoutCardGraph rejects duplicate node IDs", () => {
  assert.throws(
    () => layoutCardGraph([{ id: "dup" }, { id: "dup" }], []),
    /Duplicate card graph node ID/,
  );
});

test("cardGraphEdgeGeometry routes self-links between two sub-items cleanly to the right", () => {
  const node = {
    id: "asset-a",
    hasMedia: true,
    hasSubtitle: true,
    items: [{ id: "sg-1" }, { id: "sg-2" }],
  };
  const metrics = {
    "asset-a": estimateCardGraphMetrics(node, CARD_GRAPH_DEFAULT_WIDTH),
  };
  const positions = { "asset-a": { x: 100, y: 80 } };
  const geom = cardGraphEdgeGeometry(
    {
      id: "self-1",
      sourceNodeId: "asset-a",
      sourceItemId: "sg-1",
      targetNodeId: "asset-a",
      targetItemId: "sg-2",
    },
    positions,
    metrics,
    CARD_GRAPH_DEFAULT_WIDTH,
    0,
    1,
  );
  assert.ok(geom);
  assert.equal(geom.selfLoop, true);
  assert.ok(geom.labelX > 100 + CARD_GRAPH_DEFAULT_WIDTH);
  assert.match(geom.path, /^M /);
});

test("CardGraph SSR renders clickable card and sub-item links and single card per node", () => {
  const html = renderToStaticMarkup(
    React.createElement(CardGraph, {
      "aria-label": "Test asset graph",
      nodes: [
        {
          id: "a1",
          title: "Grand Stadium",
          href: "/assets/a1",
          subtitle: "place",
          thumbnailUrl: "/thumb/a1.webp",
          items: [
            { id: "sg1", title: "Day", href: "/assets/a1?subgroup=sg1" },
            { id: "sg2", title: "Night", href: "/assets/a1?subgroup=sg2" },
          ],
        },
      ],
      edges: [
        {
          id: "l1",
          sourceNodeId: "a1",
          sourceItemId: "sg1",
          targetNodeId: "a1",
          targetItemId: "sg2",
          label: "variant of",
        },
      ],
    }),
  );
  assert.equal((html.match(/data-node-id="a1"/g) ?? []).length, 1);
  assert.match(html, /href="\/assets\/a1"/);
  assert.match(html, /href="\/assets\/a1\?subgroup=sg1"/);
  assert.match(html, /href="\/assets\/a1\?subgroup=sg2"/);
  assert.match(html, /variant of/);
});
