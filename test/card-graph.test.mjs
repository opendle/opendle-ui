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

test("CardGraph SSR renders a labelled zoom dock with wheel and double-click zoom", () => {
  const html = renderToStaticMarkup(
    React.createElement(CardGraph, {
      "aria-label": "Zoom graph",
      nodes: [{ id: "a1", title: "Stage" }],
      edges: [],
      searchLabel: "Filter assets",
    }),
  );
  assert.match(html, /data-wheel="zoom"/);
  assert.match(html, /class="od-graph-viewport-controls od-card-graph-dock"/);
  assert.match(html, /data-variant="compact"/);
  for (const label of ["Zoom out", "Zoom in", "Fit view", "Automatic layout"]) {
    assert.match(
      html,
      new RegExp(`aria-label="${label}"[^>]*data-tooltip="${label}"`),
    );
  }
  assert.match(html, /aria-label="Reset zoom \(100%\)"/);
  assert.match(
    html,
    /<label class="od-visually-hidden"[^>]*>Filter assets<\/label>/,
  );
});

test("CardGraph SSR shows no zoom dock for an empty graph", () => {
  const html = renderToStaticMarkup(
    React.createElement(CardGraph, {
      "aria-label": "Empty graph",
      nodes: [],
      edges: [],
    }),
  );
  assert.doesNotMatch(html, /od-card-graph-dock/);
});

test("layoutCardGraph layered mode places DAG ranks left-to-right without overlap", () => {
  const nodes = [
    { id: "master", hasMedia: true, hasSubtitle: true },
    { id: "closest-a", hasMedia: true, hasSubtitle: true },
    { id: "closest-b", hasMedia: true, hasSubtitle: true },
    { id: "detail", hasMedia: true, hasSubtitle: true },
    { id: "setup2-root", hasMedia: true },
    { id: "setup2-child", hasMedia: true },
  ];
  const edges = [
    { id: "e1", sourceNodeId: "master", targetNodeId: "closest-a" },
    { id: "e2", sourceNodeId: "master", targetNodeId: "closest-b" },
    { id: "e3", sourceNodeId: "master", targetNodeId: "detail" },
    { id: "e4", sourceNodeId: "closest-a", targetNodeId: "detail" },
    { id: "e5", sourceNodeId: "setup2-root", targetNodeId: "setup2-child" },
  ];
  const layout = layoutCardGraph(nodes, edges, { layout: "layered" });
  assert.ok(layout.positions["closest-a"].x > layout.positions.master.x);
  assert.equal(
    layout.positions["closest-a"].x,
    layout.positions["closest-b"].x,
  );
  // Longest-path rank places detail strictly to the right of closest-a.
  assert.ok(layout.positions.detail.x > layout.positions["closest-a"].x);
  // Separate components stack vertically with setup2 below setup1.
  const setup1MaxY = Math.max(
    layout.positions.master.y + layout.sizes.master.height,
    layout.positions["closest-a"].y + layout.sizes["closest-a"].height,
    layout.positions["closest-b"].y + layout.sizes["closest-b"].height,
    layout.positions.detail.y + layout.sizes.detail.height,
  );
  assert.ok(layout.positions["setup2-root"].y > setup1MaxY);
  assert.ok(
    layout.positions["setup2-child"].x > layout.positions["setup2-root"].x,
  );
  // Guarantee zero bounding-box overlap across all cards.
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
      assert.equal(overlapX && overlapY, false, `${a.id} overlaps ${b.id}`);
    }
  }
});

test("layoutCardGraph layered mode breaks cycles deterministically", () => {
  const nodes = [{ id: "a" }, { id: "b" }, { id: "c" }];
  const edges = [
    { id: "e1", sourceNodeId: "a", targetNodeId: "b" },
    { id: "e2", sourceNodeId: "b", targetNodeId: "c" },
    { id: "e3", sourceNodeId: "c", targetNodeId: "a" },
  ];
  const layout = layoutCardGraph(nodes, edges, { layout: "layered" });
  assert.deepEqual(Object.keys(layout.positions).sort(), ["a", "b", "c"]);
  assert.ok(layout.positions.b.x > layout.positions.a.x);
  assert.ok(layout.positions.c.x > layout.positions.b.x);
});

test("CardGraph SSR renders layered layout and edge tone attributes", () => {
  const html = renderToStaticMarkup(
    React.createElement(CardGraph, {
      "aria-label": "Start frames tree",
      layout: "layered",
      nodes: [
        { id: "s1", title: "S01" },
        { id: "s2", title: "S02" },
      ],
      edges: [
        {
          id: "e1",
          sourceNodeId: "s1",
          targetNodeId: "s2",
          label: "place",
          tone: "coral",
        },
      ],
    }),
  );
  assert.match(html, /data-tone="coral"/);
  assert.match(html, /place/);
});

test("layoutCardGraph viewport-aware layered mode packs setups across wide viewports and stacks on narrow viewports", () => {
  const nodes = [
    { id: "a1", hasMedia: true },
    { id: "a2", hasMedia: true },
    { id: "b1", hasMedia: true },
    { id: "b2", hasMedia: true },
    { id: "c1", hasMedia: true },
    { id: "c2", hasMedia: true },
    { id: "d1", hasMedia: true },
    { id: "d2", hasMedia: true },
  ];
  const edges = [
    { id: "ea", sourceNodeId: "a1", targetNodeId: "a2" },
    { id: "eb", sourceNodeId: "b1", targetNodeId: "b2" },
    { id: "ec", sourceNodeId: "c1", targetNodeId: "c2" },
    { id: "ed", sourceNodeId: "d1", targetNodeId: "d2" },
  ];
  const wide = layoutCardGraph(nodes, edges, {
    layout: "layered",
    viewport: { width: 1440, height: 760 },
  });
  const narrow = layoutCardGraph(nodes, edges, {
    layout: "layered",
    viewport: { width: 380, height: 760 },
  });
  // Wide viewport packs pairs side-by-side to use available width.
  assert.ok(wide.width > narrow.width);
  assert.ok(wide.height < narrow.height);
  assert.ok(wide.positions.b1.x > wide.positions.a2.x);
  // Narrow viewport stacks components vertically.
  assert.equal(narrow.positions.a1.x, narrow.positions.b1.x);
  assert.ok(narrow.positions.b1.y > narrow.positions.a1.y);
});

test("layoutCardGraph viewport-aware layered mode wraps tall leaf fan-out into sub-columns without overlap", () => {
  const nodes = [
    { id: "master", hasMedia: true },
    ...Array.from({ length: 10 }, (_, idx) => ({
      id: `leaf-${idx + 1}`,
      hasMedia: true,
    })),
  ];
  const edges = Array.from({ length: 10 }, (_, idx) => ({
    id: `e-${idx + 1}`,
    sourceNodeId: "master",
    targetNodeId: `leaf-${idx + 1}`,
  }));
  const wide = layoutCardGraph(nodes, edges, {
    layout: "layered",
    viewport: { width: 1400, height: 760 },
  });
  const unHinted = layoutCardGraph(nodes, edges, { layout: "layered" });
  const leafXs = new Set(
    Array.from({ length: 10 }, (_, idx) => wide.positions[`leaf-${idx + 1}`].x),
  );
  assert.ok(
    leafXs.size >= 2,
    "Expected tall leaf column to wrap into sub-columns",
  );
  assert.ok(wide.height < unHinted.height);
  for (let i = 1; i <= 10; i += 1) {
    assert.ok(wide.positions[`leaf-${i}`].x > wide.positions.master.x);
  }
  for (let i = 0; i < nodes.length; i += 1) {
    const a = nodes[i];
    const posA = wide.positions[a.id];
    const sizeA = wide.sizes[a.id];
    for (let j = i + 1; j < nodes.length; j += 1) {
      const b = nodes[j];
      const posB = wide.positions[b.id];
      const sizeB = wide.sizes[b.id];
      const overlapX =
        posA.x < posB.x + sizeB.width && posA.x + sizeA.width > posB.x;
      const overlapY =
        posA.y < posB.y + sizeB.height && posA.y + sizeA.height > posB.y;
      assert.equal(overlapX && overlapY, false, `${a.id} overlaps ${b.id}`);
    }
  }
});

test("the focus layout puts sources left and targets right in link order", () => {
  const nodes = [
    {
      id: "focus",
      hasMedia: true,
      items: [{ id: "top" }, { id: "middle" }, { id: "bottom" }],
    },
    { id: "to-bottom", hasMedia: true },
    { id: "to-top", hasMedia: true },
    { id: "to-middle", hasMedia: true },
    { id: "target", hasMedia: true },
  ];
  const edges = [
    {
      id: "a",
      sourceNodeId: "to-bottom",
      targetNodeId: "focus",
      targetItemId: "bottom",
    },
    {
      id: "b",
      sourceNodeId: "to-top",
      targetNodeId: "focus",
      targetItemId: "top",
    },
    {
      id: "c",
      sourceNodeId: "to-middle",
      targetNodeId: "focus",
      targetItemId: "middle",
    },
    { id: "d", sourceNodeId: "focus", targetNodeId: "target" },
  ];
  const { positions, sizes } = layoutCardGraph(nodes, edges, {
    layout: "focus",
    focusNodeIds: ["focus"],
  });
  const focus = positions.focus;
  for (const id of ["to-bottom", "to-top", "to-middle"]) {
    assert.ok(positions[id].x < focus.x, `${id} is left of the focus card`);
  }
  assert.ok(positions.target.x > focus.x);
  // The sources keep the order of the rows they link to, so no links cross.
  assert.ok(positions["to-top"].y < positions["to-middle"].y);
  assert.ok(positions["to-middle"].y < positions["to-bottom"].y);
  // Cards in one column do not overlap.
  const column = ["to-top", "to-middle", "to-bottom"];
  for (let index = 1; index < column.length; index += 1) {
    const above = column[index - 1];
    assert.ok(
      positions[above].y + sizes[above].height <= positions[column[index]].y,
    );
  }
});

test("CardGraph shows expand handles only for hidden links when it can expand", () => {
  const nodes = [
    { id: "a", title: "Anna", hiddenLinks: { start: 2, end: 0 } },
    { id: "b", title: "Ben" },
  ];
  const expandable = renderToStaticMarkup(
    React.createElement(CardGraph, {
      "aria-label": "Graph",
      edges: [],
      nodes,
      onNodeExpand: () => {},
    }),
  );
  assert.match(expandable, /aria-label="Show 2 hidden incoming links of Anna"/);
  assert.equal(expandable.match(/od-card-graph-expand"/g)?.length, 1);

  const fixed = renderToStaticMarkup(
    React.createElement(CardGraph, { "aria-label": "Graph", edges: [], nodes }),
  );
  assert.doesNotMatch(fixed, /od-card-graph-expand/);
});
