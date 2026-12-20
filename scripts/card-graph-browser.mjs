import { strict as assert } from "node:assert";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import AxeBuilder from "@axe-core/playwright";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

const repositoryRoot = fileURLToPath(new URL("..", import.meta.url));
const fixtureSource = String.raw`
import React, { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { CardGraph, GraphInspector } from "./dist/index.js";

const thumbSvg =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="#2e5968"/></svg>',
  );

const nodes = [
  {
    id: "stadium",
    title: "Grand Stadium",
    href: "#asset-stadium",
    subtitle: "place · exterior",
    thumbnailUrl: thumbSvg,
    items: [
      { id: "day", title: "Daylight", href: "#asset-stadium-day", meta: "3" },
      { id: "night", title: "Night Neon", href: "#asset-stadium-night", meta: "2", depth: 1 },
    ],
  },
  {
    id: "guitar",
    title: "Vintage Guitar",
    href: "#asset-guitar",
    subtitle: "prop · instrument",
    thumbnailUrl: thumbSvg,
  },
];

const edges = [
  {
    id: "link-1",
    sourceNodeId: "guitar",
    targetNodeId: "stadium",
    targetItemId: "night",
    label: "located in",
    accessibleLabel: "Vintage Guitar located in Grand Stadium Night Neon",
  },
  {
    id: "link-self",
    sourceNodeId: "stadium",
    sourceItemId: "day",
    targetNodeId: "stadium",
    targetItemId: "night",
    label: "variant of",
    accessibleLabel: "Daylight variant of Night Neon",
  },
];

function Fixture() {
  const [selection, setSelection] = useState(null);
  const [clickedHref, setClickedHref] = useState("");
  const [deleted, setDeleted] = useState("");
  return (
    <div>
      <output data-testid="clicked-href">{clickedHref}</output>
      <output data-testid="deleted">{deleted}</output>
      <CardGraph
        aria-label="Card graph demo"
        edges={edges}
        inspector={
          selection ? (
            <GraphInspector
              onClose={() => {
                setSelection(null);
              }}
              title={selection.kind}
            >
              <p>Selected {selection.kind}</p>
            </GraphInspector>
          ) : null
        }
        nodes={nodes}
        onLinkClick={(event, target) => {
          event.preventDefault();
          setClickedHref(target.href);
        }}
        onNodesDelete={(nodeIds) => {
          setDeleted(nodeIds.join(","));
        }}
        onSelectionChange={setSelection}
        selection={selection}
      />
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Fixture />
  </StrictMode>,
);
`;

const dir = await mkdtemp(join(tmpdir(), "opendle-card-graph-"));
const bundlePath = join(dir, "fixture.js");
await build({
  stdin: {
    contents: fixtureSource,
    resolveDir: repositoryRoot,
    loader: "jsx",
  },
  bundle: true,
  format: "esm",
  outfile: bundlePath,
  logLevel: "silent",
});

const css = await readFile(join(repositoryRoot, "styles/index.css"), "utf8");
const js = await readFile(bundlePath, "utf8");

// Inline imported CSS files from styles/index.css
const cssParts = [];
for (const line of css.split("\n")) {
  const match = line.match(/@import\s+url\("\.\/(.+?)"\);/);
  if (match) {
    cssParts.push(
      await readFile(join(repositoryRoot, "styles", match[1]), "utf8"),
    );
  }
}

const browser = await chromium.launch();
try {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();
  await page.setContent(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>CardGraph test</title><style>${cssParts.join("\n")}</style></head><body><main><div id="root"></div></main><script type="module">${js}</script></body></html>`,
  );

  const cards = page.locator(".od-card-graph-card");
  await cards.first().waitFor();
  assert.equal(await cards.count(), 2, "Each node renders once");

  // Thumbnail should be proper 16:9 around 200px wide
  const thumbBox = await page
    .locator('.od-card-graph-card[data-node-id="stadium"] .od-card-graph-thumb')
    .boundingBox();
  assert.ok(thumbBox);
  const ratio = thumbBox.width / thumbBox.height;
  assert.ok(
    Math.abs(ratio - 16 / 9) < 0.08,
    `Expected 16:9 thumbnail ratio, got ${ratio}`,
  );

  // Clicking card title and subgroup title navigates cleanly
  await page
    .locator(
      '.od-card-graph-card[data-node-id="stadium"] .od-card-graph-title-link',
    )
    .click();
  assert.equal(
    await page.getByTestId("clicked-href").textContent(),
    "#asset-stadium",
  );
  await page
    .locator(
      '.od-card-graph-item[data-card-graph-item="night"] .od-card-graph-item-link',
    )
    .click();
  assert.equal(
    await page.getByTestId("clicked-href").textContent(),
    "#asset-stadium-night",
  );

  // Dragging a card moves its transform position
  const guitarCard = page.locator('.od-card-graph-card[data-node-id="guitar"]');
  const stadiumCard = page.locator(
    '.od-card-graph-card[data-node-id="stadium"]',
  );
  const before = await guitarCard.boundingBox();
  const stadiumBefore = await stadiumCard.boundingBox();
  assert.ok(before);
  assert.ok(stadiumBefore);
  await page.mouse.move(before.x + before.width / 2, before.y + 20);
  await page.mouse.down();
  await page.mouse.move(before.x + before.width / 2 + 120, before.y + 80, {
    steps: 6,
  });
  await page.mouse.up();
  const after = await guitarCard.boundingBox();
  assert.ok(after);
  assert.ok(
    Math.hypot(after.x - before.x, after.y - before.y) > 40,
    "Dragging moves the card",
  );
  const stadiumAfter = await stadiumCard.boundingBox();
  assert.ok(stadiumAfter);
  assert.ok(
    Math.abs(stadiumAfter.x - stadiumBefore.x) < 1 &&
      Math.abs(stadiumAfter.y - stadiumBefore.y) < 1,
    "Dragging a card does not move the view",
  );
  const snapped = await guitarCard.evaluate((el) =>
    [...el.style.transform.matchAll(/(-?[\d.]+)px/g)].map((m) => Number(m[1])),
  );
  assert.ok(
    snapped.length === 2 && snapped.every((value) => value % 24 === 0),
    `A dropped card snaps to the grid, got ${JSON.stringify(snapped)}`,
  );

  // Cmd or Ctrl+click adds a card to the selection, and Delete reports it.
  const selectedIds = () =>
    page
      .locator('.od-card-graph-card[data-selected="true"]')
      .evaluateAll((els) => els.map((el) => el.dataset.nodeId).sort());
  await stadiumCard.locator(".od-card-graph-subtitle").click();
  await guitarCard
    .locator(".od-card-graph-subtitle")
    .click({ modifiers: ["ControlOrMeta"] });
  assert.deepEqual(await selectedIds(), ["guitar", "stadium"]);
  await page.keyboard.press("Delete");
  assert.equal(
    await page.getByTestId("deleted").textContent(),
    "stadium,guitar",
    "Delete reports the selected cards",
  );
  await page.keyboard.press("Escape");
  assert.deepEqual(await selectedIds(), [], "Escape clears the selection");

  // Shift+drag on the background draws a frame that selects the cards.
  const graphViewport = page.locator(".od-card-graph-viewport");
  const viewportBox = await graphViewport.boundingBox();
  const guitarBox = await guitarCard.boundingBox();
  const stadiumBox = await stadiumCard.boundingBox();
  assert.ok(viewportBox && guitarBox && stadiumBox);
  const frameStart = {
    x: Math.max(viewportBox.x + 4, Math.min(guitarBox.x, stadiumBox.x) - 16),
    y: Math.max(viewportBox.y + 60, Math.min(guitarBox.y, stadiumBox.y) - 16),
  };
  const frameEnd = {
    x: Math.max(guitarBox.x, stadiumBox.x) + 24,
    y: Math.max(guitarBox.y, stadiumBox.y) + 24,
  };
  assert.ok(
    await page.evaluate(
      ({ x, y }) =>
        document
          .elementFromPoint(x, y)
          ?.matches(".od-graph-viewport, .od-graph-canvas") ?? false,
      frameStart,
    ),
    "The frame starts on the graph background",
  );
  await page.keyboard.down("Shift");
  await page.mouse.move(frameStart.x, frameStart.y);
  await page.mouse.down();
  await page.mouse.move(frameEnd.x, frameEnd.y, { steps: 6 });
  assert.equal(
    await page.locator(".od-card-graph-marquee").count(),
    1,
    "The frame shows while it is drawn",
  );
  await page.mouse.up();
  await page.keyboard.up("Shift");
  assert.deepEqual(await selectedIds(), ["guitar", "stadium"]);
  const guitarFramed = await guitarCard.boundingBox();
  assert.ok(guitarFramed);
  assert.ok(
    Math.abs(guitarFramed.x - guitarBox.x) < 1 &&
      Math.abs(guitarFramed.y - guitarBox.y) < 1,
    "A frame does not pan the view",
  );

  // A drag on one of the selected cards moves all of them.
  const stadiumFramed = await stadiumCard.boundingBox();
  assert.ok(stadiumFramed);
  await page.mouse.move(
    guitarFramed.x + guitarFramed.width / 2,
    guitarFramed.y + 20,
  );
  await page.mouse.down();
  await page.mouse.move(
    guitarFramed.x + guitarFramed.width / 2 + 96,
    guitarFramed.y + 68,
    { steps: 6 },
  );
  await page.mouse.up();
  const guitarMoved = await guitarCard.boundingBox();
  const stadiumMoved = await stadiumCard.boundingBox();
  assert.ok(guitarMoved && stadiumMoved);
  assert.ok(
    Math.abs(
      guitarMoved.x - guitarFramed.x - (stadiumMoved.x - stadiumFramed.x),
    ) < 1 &&
      Math.abs(
        guitarMoved.y - guitarFramed.y - (stadiumMoved.y - stadiumFramed.y),
      ) < 1 &&
      guitarMoved.x - guitarFramed.x > 20,
    "The selected cards move together",
  );
  assert.deepEqual(
    await selectedIds(),
    ["guitar", "stadium"],
    "A group drag keeps the selection",
  );

  // Self-link is rendered
  assert.equal(
    await page.locator('.od-card-graph-edge[data-self-loop="true"]').count(),
    1,
    "Self-link edge renders",
  );

  // Accessibility check (light mode with open inspector)
  await page
    .locator(
      '.od-card-graph-card[data-node-id="stadium"] .od-card-graph-inspect-btn',
    )
    .click();
  const inspector = page.locator(".od-graph-inspector");
  await inspector.waitFor();
  const axe = await new AxeBuilder({ page }).analyze();
  assert.deepEqual(
    axe.violations,
    [],
    `Axe violations (light): ${JSON.stringify(axe.violations, null, 2)}`,
  );

  // Dark mode check: inspector sidebar must use a dark surface and pass contrast checks
  await page.emulateMedia({ colorScheme: "dark" });
  const darkBg = await inspector.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  const rgbMatch = darkBg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  assert.ok(rgbMatch, `Expected rgb() background color, got ${darkBg}`);
  const maxChannel = Math.max(
    Number(rgbMatch[1]),
    Number(rgbMatch[2]),
    Number(rgbMatch[3]),
  );
  assert.ok(
    maxChannel < 80,
    `Expected dark inspector background in dark mode, got ${darkBg}`,
  );
  const nightLink = page.locator(
    '.od-card-graph-item[data-card-graph-item="night"] .od-card-graph-item-link',
  );
  await nightLink.hover();
  const hoverColor = await nightLink.evaluate(
    (el) => getComputedStyle(el).color,
  );
  const hoverChannels = hoverColor.match(/\d+/g)?.slice(0, 3).map(Number) ?? [];
  assert.ok(
    Math.max(...hoverChannels) > 180,
    `A hovered link stays readable in dark mode, got ${hoverColor}`,
  );
  const darkAxe = await new AxeBuilder({ page }).analyze();
  assert.deepEqual(
    darkAxe.violations,
    [],
    `Axe violations (dark): ${JSON.stringify(darkAxe.violations, null, 2)}`,
  );
} finally {
  await browser.close();
}
