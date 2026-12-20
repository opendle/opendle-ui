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
  return (
    <div>
      <output data-testid="clicked-href">{clickedHref}</output>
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
