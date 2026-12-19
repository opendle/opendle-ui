import { strict as assert } from "node:assert";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

const root = fileURLToPath(new URL("..", import.meta.url));
const fixture = String.raw`
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { useSortableList } from "./dist/index.js";
const first = Array.from({ length: 24 }, (_, index) => "t" + index);
function Tracks() {
  const [ids, setIds] = useState(first);
  const [calls, setCalls] = useState([]);
  const [plays, setPlays] = useState(0);
  const [disabled, setDisabled] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((value) => value + 1), 40);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    window.fixture = {
      reverse: () => setIds((current) => [...current].reverse()),
      disable: () => setDisabled(true),
      enable: () => setDisabled(false),
      reset: () => { setIds(first); setCalls([]); setPlays(0); },
    };
  }, []);
  // A new array and new closures on each render, as a host with a clock has.
  const sortable = useSortableList({
    ids: [...ids],
    disabled,
    label: (id) => "Track " + id.slice(1),
    onReorder: (order, move) => {
      setIds(order);
      setCalls((current) => [...current, move.id + ":" + move.from + ">" + move.to]);
    },
  });
  return <section>
    <div className="scroller" data-testid="scroller">
      <ol aria-label="Tracks" className="tracks" data-tick={tick % 2}>
        {ids.map((id, index) => <li key={id} {...sortable.item(id)}>
          <button type="button" className="row" style={{ height: 40 + (index % 3) * 16 }} {...sortable.handle(id)} onClick={() => setPlays((value) => value + 1)}>
            {"Track " + id.slice(1)}
          </button>
        </li>)}
      </ol>
    </div>
    {sortable.status}
    <output aria-label="Order">{ids.join(",")}</output>
    <output aria-label="Calls">{calls.join(" ")}</output>
    <output aria-label="Plays">{plays}</output>
    <output aria-label="Active">{sortable.activeId ?? ""}</output>
  </section>;
}
function Steps() {
  const [ids, setIds] = useState(["a", "b", "c"]);
  const sortable = useSortableList({
    ids,
    keys: "alt-arrows",
    label: (id) => "Step " + id,
    onReorder: (order) => setIds(order),
  });
  return <section>
    <ol aria-label="Steps" className="steps">
      {ids.map((id) => <li key={id} {...sortable.item(id)}>
        <button type="button" aria-label={"Move step " + id} {...sortable.handle(id)}>::</button> Step {id}
      </li>)}
    </ol>
    {sortable.status}
    <output aria-label="Step order">{ids.join(",")}</output>
  </section>;
}
createRoot(document.getElementById("root")).render(<main><h1>Sortable lists</h1><Tracks /><Steps /></main>);
`;
const result = await build({
  bundle: true,
  format: "iife",
  jsx: "automatic",
  logLevel: "silent",
  platform: "browser",
  stdin: {
    contents: fixture,
    loader: "jsx",
    resolveDir: root,
    sourcefile: "sortable-list-fixture.jsx",
  },
  write: false,
});
const css = await readFile(
  new URL("../styles/index.css", import.meta.url),
  "utf8",
);
const tokens = await readFile(
  new URL("../styles/tokens.css", import.meta.url),
  "utf8",
);
const sortableCss = await readFile(
  new URL("../styles/sortable-list.css", import.meta.url),
  "utf8",
);
assert.match(css, /sortable-list\.css/);
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Sortable lists</title><style>${tokens}${sortableCss}main{max-width:30rem;margin:auto;padding:1rem}.scroller{height:320px;overflow-y:auto;border:1px solid}.tracks,.steps{display:grid;gap:4px;list-style:none;margin:0;padding:0}.tracks li,.steps li{background:Canvas}.row{display:block;inline-size:100%;text-align:start}output{display:block}</style></head><body><div id="root"></div></body></html>`;
const browser = await chromium.launch({
  executablePath: existsSync("/usr/bin/google-chrome")
    ? "/usr/bin/google-chrome"
    : undefined,
  headless: true,
});

const text = (page, name) =>
  page.getByRole("status", { name, exact: true }).textContent();
const active = (page, value) =>
  page.waitForFunction(
    (expected) => {
      const output = document.querySelector('output[aria-label="Active"]');
      return expected === null
        ? output?.textContent !== ""
        : output?.textContent === expected;
    },
    value,
    { timeout: 5000 },
  );
const row = (page, id) =>
  page.getByRole("button", { name: `Track ${String(id)}`, exact: true });
const centre = (box) => ({
  x: box.x + box.width / 2,
  y: box.y + box.height / 2,
});
const frames = (page, count = 2) =>
  page.evaluate(
    (n) =>
      new Promise((resolve) => {
        const step = (left) =>
          left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1));
        step(n);
      }),
    count,
  );
const sortState = (page) =>
  page.locator(".tracks > li").evaluateAll((items) =>
    items.map((item) => ({
      sort: item.dataset.sort ?? "",
      transform: item.style.transform,
      transition: item.style.transition,
    })),
  );

async function open(context) {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setContent(html);
  await page.addScriptTag({ content: result.outputFiles[0].text });
  await row(page, 0).waitFor();
  return { page, errors };
}

try {
  const context = await browser.newContext({
    viewport: { width: 800, height: 900 },
  });
  const { page, errors } = await open(context);

  // A mouse drag shows a live preview and drops once.
  const start = centre(await row(page, 0).boundingBox());
  const third = centre(await row(page, 2).boundingBox());
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x, start.y + 3);
  await frames(page);
  assert.equal(await text(page, "Active"), "", "3 px must not start a drag.");
  await page.mouse.move(start.x, third.y + 4, { steps: 10 });
  await active(page, "t0");
  await frames(page, 3);
  const during = await sortState(page);
  assert.equal(during[0].sort, "dragging");
  assert.equal(during[0].transition, "none");
  const dragged = centre(await row(page, 0).boundingBox());
  assert.ok(
    Math.abs(dragged.y - (third.y + 4)) < 1.5,
    "The dragged item must follow the pointer.",
  );
  const shift = await page
    .locator(".tracks > li")
    .evaluateAll((items) => items[1].offsetTop - items[0].offsetTop);
  for (const index of [1, 2]) {
    assert.equal(during[index].sort, "shifting");
    assert.equal(during[index].transform, `translate3d(0px, ${-shift}px, 0px)`);
    assert.match(during[index].transition, /^transform 150ms/);
  }
  assert.equal(during[3].sort, "");
  assert.equal(during[3].transform, "");
  await page.waitForTimeout(120);
  assert.equal(
    await text(page, "Active"),
    "t0",
    "A host render during a drag must keep the drag.",
  );
  await page.mouse.up();
  assert.equal(await text(page, "Calls"), "t0:0>2");
  assert.equal(
    await text(page, "Plays"),
    "0",
    "The click after a drop must not reach the row.",
  );
  const after = await sortState(page);
  assert.ok(
    after.every((item) => item.sort === "" && item.transform === ""),
    "A drop must clear every transform.",
  );
  assert.match((await text(page, "Order")) ?? "", /^t1,t2,t0,t3,/);
  assert.equal(
    await page.locator("[aria-live=polite]").first().textContent(),
    "Track 0 moved to position 3 of 24.",
  );

  // A click without a drag works; a drag back to its slot calls nothing.
  await row(page, 5).click();
  assert.equal(await text(page, "Plays"), "1");
  const five = centre(await row(page, 5).boundingBox());
  await page.mouse.move(five.x, five.y);
  await page.mouse.down();
  await page.mouse.move(five.x, five.y + 12, { steps: 4 });
  await page.mouse.move(five.x, five.y, { steps: 4 });
  await page.mouse.up();
  assert.equal(await text(page, "Calls"), "t0:0>2");
  assert.equal(await text(page, "Plays"), "1");

  // Escape cancels an active drag, and its click does not reach the row.
  await page.mouse.move(five.x, five.y);
  await page.mouse.down();
  await page.mouse.move(five.x, five.y + 120, { steps: 6 });
  await active(page, "t5");
  await page.keyboard.press("Escape");
  await active(page, "");
  await page.mouse.up();
  assert.equal(await text(page, "Calls"), "t0:0>2");
  assert.equal(await text(page, "Plays"), "1");
  assert.ok((await sortState(page)).every((item) => item.transform === ""));

  // A list change and a disabled list cancel a drag.
  for (const change of ["reverse", "disable"]) {
    await page.getByTestId("scroller").evaluate((element) => {
      element.scrollTop = 0;
    });
    const box = centre(await page.locator(".row").nth(3).boundingBox());
    const calls = await text(page, "Calls");
    await page.mouse.move(box.x, box.y);
    await page.mouse.down();
    await page.mouse.move(box.x, box.y + 90, { steps: 6 });
    await active(page, null);
    await page.evaluate((name) => window.fixture[name](), change);
    await active(page, "");
    assert.ok((await sortState(page)).every((item) => item.transform === ""));
    await page.waitForTimeout(500);
    const plays = await text(page, "Plays");
    await page.mouse.move(box.x, box.y);
    await page.mouse.up();
    assert.equal(await text(page, "Calls"), calls);
    assert.equal(
      await text(page, "Plays"),
      plays,
      "The release of a cancelled drag must not click.",
    );
    await page.evaluate(() => window.fixture.enable());
  }
  await page.evaluate(() => window.fixture.reset());
  await frames(page);

  // The pointer near the bottom edge scrolls the list, and the preview follows.
  const scroller = page.getByTestId("scroller");
  await scroller.evaluate((element) => {
    element.scrollTop = 0;
  });
  const bounds = await scroller.boundingBox();
  const top = centre(await row(page, 1).boundingBox());
  await page.mouse.move(top.x, top.y);
  await page.mouse.down();
  await page.mouse.move(top.x, bounds.y + bounds.height - 6, { steps: 12 });
  await page.waitForTimeout(700);
  const scrolled = await scroller.evaluate((element) => element.scrollTop);
  assert.ok(scrolled > 150, `Auto-scroll moved ${scrolled}px.`);
  const follow = centre(await row(page, 1).boundingBox());
  assert.ok(
    Math.abs(follow.y - (bounds.y + bounds.height - 6)) < 30,
    "The dragged item must stay under the pointer while the list scrolls.",
  );
  await page.mouse.up();
  const moved = (await text(page, "Calls")) ?? "";
  assert.match(moved, /^t1:1>(\d+)$/);
  assert.ok(Number(moved.split(">")[1]) > 6, "The drop must use the scroll.");
  await page.evaluate(() => window.fixture.reset());
  await frames(page);
  await scroller.evaluate((element) => {
    element.scrollTop = 0;
  });

  // Arrow keys move the focused item and keep the focus on its handle.
  await row(page, 0).focus();
  assert.equal(
    await row(page, 0).getAttribute("aria-keyshortcuts"),
    "ArrowUp ArrowDown",
  );
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  assert.match((await text(page, "Order")) ?? "", /^t1,t2,t0,/);
  assert.equal(
    await row(page, 0).evaluate(
      (element) => element === document.activeElement,
    ),
    true,
  );
  await page.keyboard.press("ArrowUp");
  assert.match((await text(page, "Order")) ?? "", /^t1,t0,t2,/);
  assert.equal(
    await page.locator("[aria-live=polite]").first().textContent(),
    "Track 0 moved to position 2 of 24.",
  );
  const describedBy = await row(page, 0).getAttribute("aria-describedby");
  assert.match(
    await page.locator(`[id="${describedBy}"]`).textContent(),
    /up or down arrow key/,
  );
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  assert.match(
    (await text(page, "Calls")) ?? "",
    /t0:1>0$/,
    "A move before the first slot must not call the host.",
  );
  assert.equal((await text(page, "Calls"))?.split(" ").length, 4);

  // The alt-arrows mode ignores plain arrows.
  const step = page.getByRole("button", { name: "Move step a" });
  assert.equal(
    await step.getAttribute("aria-keyshortcuts"),
    "Alt+ArrowUp Alt+ArrowDown",
  );
  await step.focus();
  await page.keyboard.press("ArrowDown");
  assert.equal(await text(page, "Step order"), "a,b,c");
  await page.keyboard.press("Alt+ArrowDown");
  assert.equal(await text(page, "Step order"), "b,a,c");
  assert.equal(
    await step.evaluate((element) => element === document.activeElement),
    true,
  );

  const axe = await new AxeBuilder({ page }).analyze();
  assert.deepEqual(axe.violations, [], "The sortable fixture must pass Axe.");

  // With reduced motion, the items do not slide.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => window.fixture.reset());
  await frames(page);
  const calm = centre(await row(page, 0).boundingBox());
  await page.mouse.move(calm.x, calm.y);
  await page.mouse.down();
  await page.mouse.move(calm.x, calm.y + 70, { steps: 6 });
  await active(page, "t0");
  await frames(page, 3);
  const reduced = await sortState(page);
  assert.equal(reduced[1].sort, "shifting");
  assert.equal(reduced[1].transition, "none");
  await page.mouse.up();
  assert.deepEqual(errors, []);
  await context.close();

  // Touch: a swipe scrolls, a long press drags without a page scroll.
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const touch = await open(phone);
  const session = await phone.newCDPSession(touch.page);
  const touchAt = (type, point) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: point ? [{ x: point.x, y: point.y }] : [],
    });
  const phoneScroller = touch.page.getByTestId("scroller");
  const swipe = centre(await row(touch.page, 4).boundingBox());
  await touchAt("touchStart", swipe);
  for (let index = 1; index <= 8; index += 1)
    await touchAt("touchMove", { x: swipe.x, y: swipe.y - index * 15 });
  await touchAt("touchEnd");
  await touch.page.waitForTimeout(200);
  assert.ok(
    (await phoneScroller.evaluate((element) => element.scrollTop)) > 40,
    "A swipe on a row must scroll the list.",
  );
  assert.equal(await text(touch.page, "Calls"), "");
  await phoneScroller.evaluate((element) => {
    element.scrollTop = 0;
  });
  await touch.page.waitForTimeout(100);

  const press = centre(await row(touch.page, 0).boundingBox());
  const target = centre(await row(touch.page, 3).boundingBox());
  await touchAt("touchStart", press);
  await active(touch.page, "t0");
  for (let index = 1; index <= 8; index += 1)
    await touchAt("touchMove", {
      x: press.x,
      y: press.y + ((target.y + 6 - press.y) * index) / 8,
    });
  await frames(touch.page);
  assert.equal(
    await phoneScroller.evaluate((element) => element.scrollTop),
    0,
    "An active touch drag must not scroll the list.",
  );
  await touchAt("touchEnd");
  await touch.page.waitForTimeout(100);
  assert.equal(await text(touch.page, "Calls"), "t0:0>3");
  assert.equal(await text(touch.page, "Plays"), "0");
  assert.deepEqual(touch.errors, []);
  await phone.close();

  process.stdout.write("Sortable list browser checks passed.\n");
} finally {
  await browser.close();
}
