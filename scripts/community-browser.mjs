import { strict as assert } from "node:assert";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

// Optional argument: a directory that receives screenshots for review.
assert.ok(process.argv.length <= 3, "This check accepts one optional path.");
const screenshots = process.argv[2] ?? null;
const root = fileURLToPath(new URL("..", import.meta.url));
const fixture = `
import React, {useState} from "react";
import {createRoot} from "react-dom/client";
import {
  Card, Conversation, ConversationPost, DateRangeControl, InboxList,
  RecordTable, Section, StackedBarChart, ChartLegend, lastDays,
  DonutChart, MetricTile, NetworkIcon, RankedPostList,
} from "./dist/index.js";

const base = {avatarUrl: null, createdAt: "2026-11-14T09:00:00Z", own: false, liked: false, likeCount: null, state: "new", canReply: true, canLike: true, depth: 0};
const start = [
  {...base, id: "m1", authorName: "Jonas Weber", authorHandle: "@jonasweber", when: "2 d", text: "Been on repeat since Tuesday.", liked: true, likeCount: 14, state: "replied"},
  {...base, id: "m2", authorName: "Vincent", authorHandle: "", when: "2 d", text: "@jonasweber that makes my week.", own: true, depth: 1},
  {...base, id: "m3", authorName: "Mara Keys", authorHandle: "@mara.keys", when: "3 h", text: "The bridge at 0:42 gave me chills. Is the full song out yet?", likeCount: 6},
  {...base, id: "m4", authorName: "Léa Fontaine", authorHandle: "@lea.fontaine", when: "1 h", text: "Paris show when?", likeCount: 2, canLike: false},
  {...base, id: "m5", authorName: "driftwood.audio", authorHandle: "@driftwood.audio", when: "25 min", text: "Who mixed this? The low end is so clean.", state: "ignored"},
];
const days = Array.from({length: 30}, (_, index) => new Date(Date.UTC(2026, 9, 16 + index)).toISOString().slice(0, 10));
const names = ["Instagram", "TikTok", "YouTube", "Facebook", "Threads", "X", "Bluesky", "Pinterest", "Tumblr", "Mastodon", "LinkedIn",
  "Twitch", "Reddit", "Snapchat", "Discord", "Telegram", "Vimeo", "Medium", "Substack", "Kick"];
const series = names.map((label, slot) => ({id: label, label, slot, total: String((slot + 1) * 310),
  values: days.map((_, day) => (slot === 2 && day < 4 ? null : Math.round(40 + 30 * Math.sin(day / 3 + slot) + slot * 6)))}));

function App() {
  const [messages, setMessages] = useState(start);
  const [sent, setSent] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [range, setRange] = useState(lastDays("2026-11-14", 30));
  const [opened, setOpened] = useState("");
  const [selected, setSelected] = useState("");
  const select = ({from, to}) => setSelected(from + " " + to);
  window.sent = sent;
  window.drafts = drafts;
  const saveDraft = (id, text) => setDrafts((current) => {
    const next = {...current};
    if (text === "") delete next[id];
    else next[id] = text;
    return next;
  });
  const patch = (id, change) => setMessages((list) => list.map((m) => m.id === id ? {...m, ...change} : m));
  return (
    <main style={{padding: 16, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 28, maxWidth: 1100, margin: "0 auto"}}>
      <h1 className="od-visually-hidden">Community and analytics parts</h1>
      <Card>
        <InboxList label="Inbox" empty="No messages" selectedId="m3" items={start.filter((m) => !m.own).map((m) => ({
          id: m.id, network: "instagram", authorName: m.authorName, avatarUrl: null, text: m.text, when: m.when,
          createdAt: m.createdAt, context: "Take Me With You", href: "#" + m.id}))}/>
      </Card>
      <Card>
        <Conversation messages={messages} selectedId="m3" limit={60}
          mention={(message) => message.authorHandle}
          replyDraft={(id) => drafts[id] ?? ""}
          onReplyDraftSave={saveDraft}
          suggestions={["Thank you! The full version is out on Friday.", "So happy you like it"]}
          savedReplies={[{id: "thanks", name: "Thank you", text: "Thanks for listening"}]}
          errorMessage={() => "The request failed."}
          onReply={async (id, text) => { if (text.includes("fail")) throw new Error("no"); setSent((list) => [...list, [id, text]]); saveDraft(id, ""); patch(id, {state: "replied"}); }}
          onLike={(id, liked) => patch(id, {liked})}
          onIgnore={(id) => { saveDraft(id, ""); patch(id, {state: "ignored"}); }}
          onRestore={(id) => patch(id, {state: "new"})}
          post={<ConversationPost network="instagram" title="Take Me With You" when="10 Nov, 12:30"
            text={["The night we wrote the chorus, nobody wanted to go home.", "", "Full video on YouTube.", "Lyrics:", "Take me with you", "Into the night", "Where the city sleeps", "And the radio plays"].join("\\n")} stats={["18.4K views", "1,204 likes", "37 comments"]} url="https://example.com/p"
            media={[{type: "image", src: "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#5b6cff"/></svg>')}]}/>}/>
      </Card>
      <Section title="Views" actions={<DateRangeControl label="Period" fromLabel="From" toLabel="To" today="2026-11-14" value={range} onChange={setRange}
        presets={[{days: 7, label: "7 days"}, {days: 30, label: "30 days"}, {days: 90, label: "90 days"}]}/>}>
        <ChartLegend label="Channels" items={series.slice(0, 9).map(({id, label, slot}) => ({id, label, slot}))}/>
        <Card padded><StackedBarChart label="Views by channel" days={days} series={series} locale="en-GB" onSelectDays={select}/></Card>
        <p id="range">{range.from} {range.to}</p>
        <p id="selected">{selected}</p>
        <Card padded><StackedBarChart label="Comments by channel" days={days} locale="en-GB"
          series={series.slice(0, 2).map((entry) => ({...entry, total: "0", values: days.map(() => 0)}))}/></Card>
        <Card padded><StackedBarChart label="Likes by channel" days={days} locale="en-GB" series={[]}/></Card>
        <Card padded><StackedBarChart label="Followers by channel" variant="area" days={days} locale="en-GB" onSelectDays={select}
          series={series.slice(0, 4).map((entry) => ({...entry, values: entry.values.map((value, day) => value === null ? null : 1000 + entry.slot * 400 + day * 10)}))}/></Card>
      </Section>
      <RecordTable label="Best posts" onOpen={setOpened}
        columns={[{id: "post", label: "Post"}, {id: "views", label: "Views", numeric: true}, {id: "likes", label: "Reactions", numeric: true}]}
        rows={[{id: "p1", title: "Take Me With You", label: "Take Me With You", cells: ["18.4K", "1,204"]}, {id: "p2", title: "Paper Lanterns", label: "Paper Lanterns", cells: ["9.1K", "640"]}]}/>
      <p id="opened">{opened}</p>
      <section aria-label="Followers" className="home-sample" style={{display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: 12}}>
        <dl className="od-metrics" style={{gridTemplateColumns: "repeat(2, minmax(0, 1fr))"}}>
          <MetricTile label="Followers" value="12.4K" change="+3%" trend="up" points={[1, 2, 3, 4]}/>
          <MetricTile label="Views" value="18.4K" change="+12%" trend="up" points={[3, 2, 4, 5]}/>
          <MetricTile label="Likes" value="1,204" change="-3%" trend="down" points={[5, 4, 4, 3]}/>
          <MetricTile label="Comments" value="88" change="+1%" trend="up" points={[1, 1, 2, 2]}/>
        </dl>
        <div className="od-card" style={{padding: 16}}>
          <DonutChart label="Follower share" totalLabel="followers" formatValue={(value) => value.toLocaleString("en-GB")}
            items={[
              {id: "youtube", label: "YouTube", value: 6200, slot: 2, icon: <NetworkIcon network="youtube"/>},
              {id: "instagram", label: "Instagram", value: 4100, slot: 0, icon: <NetworkIcon network="instagram"/>},
              {id: "tiktok", label: "TikTok", value: 2050, slot: 1, icon: <NetworkIcon network="tiktok"/>},
              {id: "bluesky", label: "Bluesky", value: 0, slot: 6, icon: <NetworkIcon network="bluesky"/>},
              {id: "threads", label: "Threads", value: 12, slot: 4, icon: <NetworkIcon network="threads"/>},
            ]}/>
        </div>
        <div className="od-card compact-donut" style={{padding: 16, width: 240}}>
          <DonutChart label="Compact share" legend={false}
            items={[
              {id: "youtube", label: "YouTube", value: 6200, slot: 2},
              {id: "instagram", label: "Instagram", value: 4100, slot: 0},
            ]}/>
        </div>
      </section>
      <div className="od-card">
        <RankedPostList label="Top posts" activeMetric="views" empty="No posts" onOpen={setOpened}
          items={[
            {id: "r1", title: "Take Me With You — the night we wrote the chorus, nobody wanted to go home, so we kept the tape running", network: "youtube", channel: "tubededentifrice",
              at: "2026-11-10T12:30:00Z", previewUrl: "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="90" height="160"><rect width="90" height="160" fill="#b56c4a"/></svg>'), video: true,
              metrics: [{id: "views", label: "Views", value: "18.4K"}, {id: "likes", label: "Likes", value: "1.2K"}, {id: "comments", label: "Comments", value: "37"}]},
            {id: "r2", title: "Northern Lights", network: "bluesky", channel: "vincent.music", at: "2026-11-02T09:00:00Z", previewUrl: null,
              metrics: [{id: "views", label: "Views", value: "9.1K"}, {id: "likes", label: "Likes", value: "640"}, {id: "comments", label: "Comments", value: "8"}]},
          ]}/>
      </div>
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App/>);`;
const bundled = await build({
  stdin: { contents: fixture, loader: "jsx", resolveDir: root },
  bundle: true,
  write: false,
  format: "iife",
});
const directory = mkdtempSync(join(tmpdir(), "opendle-community-"));
const pagePath = join(directory, "index.html");
writeFileSync(
  pagePath,
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Community</title><link rel="stylesheet" href="${pathToFileURL(join(root, "styles/index.css")).href}"></head><body><div id="root"></div><script>${bundled.outputFiles[0].text.replaceAll("</script", "<\\/script")}</script></body></html>`,
);
const pageUrl = pathToFileURL(pagePath).href;
const browser = await chromium.launch({ headless: true });
// The days and the values of the views chart of the fixture.
const dayCount = 30;
const dayX = (box, day) =>
  box.x + 44 + ((box.width - 44) / dayCount) * (day + 0.5);
const viewSum = (slot, first, last) =>
  Array.from({ length: last - first + 1 }, (_, index) =>
    Math.round(40 + 30 * Math.sin((first + index) / 3 + slot) + slot * 6),
  ).reduce((sum, value) => sum + value, 0);

async function audit(page, name) {
  assert.deepEqual(
    (await new AxeBuilder({ page }).analyze()).violations.map(
      (violation) => `${violation.id}: ${violation.nodes[0]?.html ?? ""}`,
    ),
    [],
    name,
  );
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
    true,
    `${name}: horizontal overflow`,
  );
  if (screenshots !== null) {
    await page.screenshot({
      path: join(screenshots, `${name}.png`),
      fullPage: true,
    });
  }
}

/** A click, a drag, or the keyboard selects the days of the views chart. */
async function checkDaySelection({ chart, figure, name, page, plot, tip }) {
  // A click, a drag, or the keyboard selects days.
  assert.deepEqual(
    await chart.evaluate((svg) => [
      getComputedStyle(svg).cursor,
      getComputedStyle(svg).touchAction,
    ]),
    ["pointer", "pan-y"],
  );
  const selected = page.locator("#selected");
  const band = figure.locator(".od-chart-selection rect");
  const dayY = plot.y + plot.height / 2;
  await page.mouse.click(dayX(plot, 4), dayY);
  assert.equal(await selected.textContent(), "2026-10-20 2026-10-20");
  assert.equal(await band.count(), 0);
  // A drag to an earlier day: the band and the sum of each series.
  await page.mouse.move(dayX(plot, 8), dayY);
  await page.mouse.down();
  await page.mouse.move(dayX(plot, 3), dayY, { steps: 5 });
  await band.waitFor();
  await tip.getByText(/^19\s?–\s?24 Oct 2026$/).waitFor();
  assert.equal(
    await tip
      .locator(".od-chart-tooltip-row")
      .last()
      .locator("b")
      .textContent(),
    String(viewSum(0, 3, 8)),
  );
  if (screenshots !== null) {
    await figure.screenshot({
      path: join(screenshots, `${name}-chart-selection.png`),
    });
  }
  await page.mouse.up();
  assert.equal(await selected.textContent(), "2026-10-19 2026-10-24");
  assert.equal(await band.count(), 0);
  // Escape cancels a drag. The press gives the focus to the chart.
  await chart.blur();
  await page.mouse.move(dayX(plot, 10), dayY);
  await page.mouse.down();
  await page.mouse.move(dayX(plot, 14), dayY, { steps: 3 });
  await band.waitFor();
  await page.keyboard.press("Escape");
  await band.waitFor({ state: "detached" });
  await page.mouse.up();
  assert.equal(await selected.textContent(), "2026-10-19 2026-10-24");
  await page.mouse.move(0, 0);
  // The keyboard: Enter selects the day, Shift and an arrow a range.
  await chart.focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  assert.equal(await selected.textContent(), "2026-10-16 2026-10-16");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("Shift+ArrowRight");
  await band.waitFor();
  assert.match(
    await page
      .locator(`[id="${await chart.getAttribute("aria-describedby")}"]`)
      .textContent(),
    /^18\s?–\s?20 Oct 2026$/,
  );
  await page.keyboard.press("Escape");
  await band.waitFor({ state: "detached" });
  await page.keyboard.press("Shift+ArrowLeft");
  await page.keyboard.press("Space");
  assert.equal(await selected.textContent(), "2026-10-19 2026-10-20");
  await page.keyboard.press("Space");
  assert.equal(await selected.textContent(), "2026-10-19 2026-10-19");
  await page.keyboard.press("Escape");
  // A chart without onSelectDays is an image, as before.
  assert.equal(
    await page.getByRole("img", { name: "Comments by channel" }).count(),
    1,
  );
}

try {
  // Each color scheme and width has its own context: they run at the same
  // time.
  await Promise.all(
    ["light", "dark"].flatMap((colorScheme) =>
      [1440, 768, 390].map(async (width) => {
        const context = await browser.newContext({
          colorScheme,
          reducedMotion: "reduce",
          viewport: { width, height: 900 },
        });
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await page.goto(pageUrl);
        await page.evaluate(() => document.fonts.ready);
        const name = `${colorScheme}-${String(width)}`;

        // The selected message has the open reply box, with the mention.
        const box = page.getByRole("textbox", { name: "Reply to Mara Keys" });
        await box.waitFor();
        assert.equal(await box.inputValue(), "@mara.keys ");
        assert.equal(
          await box.evaluate((area) => area === document.activeElement),
          true,
        );
        assert.equal(
          await page
            .getByRole("link", { name: /Mara Keys/ })
            .getAttribute("aria-current"),
          "true",
        );
        await page.getByText("11 / 60").waitFor();

        // The arrow keys move the focus between the inbox messages.
        const inbox = page.getByRole("navigation", { name: "Inbox" });
        const focusedRow = () =>
          inbox.evaluate((list) =>
            [...list.querySelectorAll(".od-inbox-row")].indexOf(
              document.activeElement,
            ),
          );
        await inbox.locator(".od-inbox-row").first().focus();
        await page.keyboard.press("ArrowUp");
        assert.equal(await focusedRow(), 0);
        await page.keyboard.press("ArrowDown");
        assert.equal(await focusedRow(), 1);
        await box.focus();
        const send = page.locator(".od-reply-send");
        assert.equal(
          await send.isDisabled(),
          true,
          "the mention alone is no reply",
        );
        await audit(page, `${name}-conversation`);

        // Blurring saves a reply draft; reopening restores it; clearing to
        // mention-only removes it.
        await box.fill("@mara.keys Draft text");
        await box.blur();
        assert.deepEqual(await page.evaluate(() => window.drafts), {
          m3: "@mara.keys Draft text",
        });
        await page.getByRole("button", { name: "Reply" }).nth(1).click();
        await box.waitFor({ state: "detached" });
        await page.getByRole("button", { name: "Reply" }).nth(1).click();
        await box.waitFor();
        assert.equal(await box.inputValue(), "@mara.keys Draft text");
        await box.fill("@mara.keys ");
        await box.blur();
        assert.deepEqual(await page.evaluate(() => window.drafts), {});

        // A saved reply keeps the mention and returns focus without sending.
        await page.getByRole("button", { name: "Saved replies" }).click();
        await page
          .getByRole("menu", { name: "Saved replies" })
          .getByRole("menuitem", { name: /Thank you/ })
          .click();
        assert.equal(
          await page.getByRole("menu", { name: "Saved replies" }).count(),
          0,
          "the list closes after a choice",
        );
        assert.equal(await box.inputValue(), "@mara.keys Thanks for listening");
        assert.equal(
          await box.evaluate((area) => area === document.activeElement),
          true,
        );
        assert.equal(await page.evaluate(() => window.sent.length), 0);
        await box.fill("@mara.keys ");

        // A suggestion goes after the mention. The user can edit it.
        await page
          .getByRole("button", { name: "So happy you like it" })
          .click();
        assert.equal(await box.inputValue(), "@mara.keys So happy you like it");
        // Shift+Enter adds a line and the textarea grows.
        const before = (await box.boundingBox()).height;
        await box.press("Shift+Enter");
        await box
          .pressSequentially("Second line\nx", { delay: 0 })
          .catch(() => {});
        assert.equal(await page.evaluate(() => window.sent.length), 1);
        assert.match(
          await page.evaluate(() => window.sent[0][1]),
          /^@mara\.keys So happy you like it\nSecond line$/,
        );
        assert.ok(before > 0);
        await box.waitFor({ state: "detached" });
        assert.deepEqual(await page.evaluate(() => window.drafts), {});

        // Another comment has a reply link that opens a box there.
        await page.getByRole("button", { name: "Reply" }).nth(2).click();
        const second = page.getByRole("textbox", {
          name: "Reply to Léa Fontaine",
        });
        assert.equal(await second.inputValue(), "@lea.fontaine ");
        assert.equal(
          await page.getByRole("group", { name: "Suggestions" }).count(),
          0,
          "only the selected message has suggestions",
        );
        await second.fill("x".repeat(61));
        await page.getByText("61 / 60").waitFor();
        await second.press("Enter");
        assert.equal(await page.evaluate(() => window.sent.length), 1);
        // The picture of the post keeps its 16:9 proportions.
        const media = await page
          .locator(".od-conversation-post .od-post-detail-media")
          .boundingBox();
        assert.ok(
          Math.abs(media.width / media.height - 16 / 9) < 0.02,
          `${name}: the post picture is cut (${String(media.width)} × ${String(media.height)})`,
        );
        // A long post shows its first lines; More shows all of them.
        const postText = page.locator(".od-conversation-post-text");
        const short = (await postText.boundingBox()).height;
        await page.getByRole("button", { name: "More" }).click();
        assert.equal(
          await page
            .locator(".od-conversation-post-more")
            .getAttribute("aria-expanded"),
          "true",
        );
        assert.ok((await postText.boundingBox()).height > short + 20);
        await page.getByRole("button", { name: "Less" }).click();
        assert.ok(Math.abs((await postText.boundingBox()).height - short) <= 1);
        // The emoji button adds an emoji at the caret.
        await second.fill("@lea.fontaine Soon ");
        await page.getByRole("button", { name: "Emoji" }).click();
        const grid = page.getByRole("group", { name: "Emoji" });
        // The search field finds an emoji by its words; Enter takes the first.
        const search = page.getByRole("searchbox", { name: "Search emoji" });
        assert.equal(
          await search.evaluate(
            (element) => element === document.activeElement,
          ),
          true,
        );
        await search.fill("guitar");
        assert.deepEqual(await grid.getByRole("button").allTextContents(), [
          "🎸",
        ]);
        await search.fill("flag france");
        assert.deepEqual(await grid.getByRole("button").allTextContents(), [
          "🇫🇷",
        ]);
        await search.fill("no-such-emoji");
        await page.getByText("No emoji").waitFor();
        await search.fill("");
        // The grid is fixed to the window: no container cuts it.
        const gridBox = await grid.boundingBox();
        const viewport = page.viewportSize();
        assert.ok(
          gridBox.y >= 0 &&
            gridBox.y + gridBox.height <= viewport.height &&
            gridBox.x >= 0 &&
            gridBox.x + gridBox.width <= viewport.width,
          `the emoji grid is in the window: ${JSON.stringify(gridBox)}`,
        );
        assert.equal(
          await grid.evaluate((element) => {
            const box = element.getBoundingClientRect();
            return element.contains(
              document.elementFromPoint(box.left + 10, box.bottom - 10),
            );
          }),
          true,
          "the last row of the grid is on top",
        );
        await audit(page, `${name}-emoji`);
        await grid.getByRole("button").first().click();
        assert.equal(await second.inputValue(), "@lea.fontaine Soon 🧡");
        // The reply box grows with all its lines and never scrolls.
        await second.fill(
          Array.from({ length: 30 }, (_, line) => `Line ${String(line)}`).join(
            "\n",
          ),
        );
        assert.equal(
          await second.evaluate(
            (element) => element.scrollHeight <= element.clientHeight + 1,
          ),
          true,
          "the reply box shows all lines",
        );
        // A failed send keeps the text.
        await second.fill("fail");
        await second.press("Enter");
        await page.getByRole("alert").waitFor();
        assert.equal(await second.inputValue(), "fail");

        // Like where the network permits it, ignore and restore.
        const likes = page.getByRole("button", { name: /^Like(, \d+)?$/ });
        assert.equal(await likes.count(), 3);
        await likes.nth(1).click();
        assert.equal(await likes.nth(1).getAttribute("aria-pressed"), "true");
        // A message with a reply box has its ignore button in the open box,
        // next to the send button.
        const ignore = page.getByRole("button", { name: "Ignore" });
        assert.equal(await ignore.count(), 1);
        assert.equal(
          await ignore.evaluate(
            (button) =>
              button.nextElementSibling?.classList.contains("od-reply-send") ??
              false,
          ),
          true,
        );
        await page.getByRole("button", { name: "Move to the inbox" }).click();
        assert.equal(await ignore.count(), 1);
        await ignore.click();
        assert.equal(await page.locator(".od-reply").count(), 0);
        assert.deepEqual(await page.evaluate(() => window.drafts), {});
        assert.equal(await ignore.count(), 0);
        assert.equal(
          await page.getByRole("button", { name: "Move to the inbox" }).count(),
          1,
        );

        // The chart: a pointer or the arrow keys give the values of one day.
        const chart = page.getByRole("application", {
          name: "Views by channel",
        });
        const figure = page.locator("figure.od-chart").first();
        await chart.scrollIntoViewIfNeeded();
        assert.equal(
          await figure.locator(".od-chart-legend > span").count(),
          19,
          "the nineteenth and later series are one Other series",
        );
        await figure.locator(".od-chart-legend").getByText("Other").waitFor();
        assert.equal(
          await page
            .getByRole("list", { name: "Channels" })
            .getByRole("listitem")
            .count(),
          9,
        );
        // Eighteen different colours and one neutral colour.
        const fills = await figure
          .locator(".od-chart-swatch")
          .evaluateAll((marks) =>
            marks.map((mark) => getComputedStyle(mark).backgroundColor),
          );
        assert.equal(new Set(fills).size, 19);
        // Each day has one top segment. Only it is round.
        assert.equal(
          await figure.locator('.od-chart-bar[data-top="true"]').count(),
          30,
        );
        const plot = await chart.boundingBox();
        assert.ok(
          Math.abs(
            plot.width -
              (await figure.locator(".od-chart-plot").boundingBox()).width,
          ) <= 1,
        );
        await page.mouse.move(
          plot.x + plot.width / 3,
          plot.y + plot.height / 2,
        );
        const tip = figure.locator(".od-chart-tooltip");
        await tip.waitFor();
        assert.equal(await tip.locator(".od-chart-tooltip-row").count(), 19);
        const tipBox = await tip.boundingBox();
        assert.ok(tipBox.x >= 0 && tipBox.x + tipBox.width <= width);
        // The series under the pointer is marked in the values of the day.
        const under = (x, y) =>
          page.evaluate(
            ([pointX, pointY]) =>
              document
                .elementFromPoint(pointX, pointY)
                ?.closest("[data-slot]")
                ?.getAttribute("data-slot") ?? null,
            [x, y],
          );
        const marked = async (scope) =>
          scope
            .locator('.od-chart-tooltip-row[data-active="true"] .od-chart-key')
            .evaluateAll((keys) => keys.map((key) => key.dataset.slot));
        const barSlot = await under(
          plot.x + plot.width / 3,
          plot.y + plot.height / 2,
        );
        assert.notEqual(barSlot, null);
        assert.deepEqual(await marked(figure), [barSlot]);
        await audit(page, `${name}-chart`);
        await page.mouse.move(0, 0);
        await chart.focus();
        await page.keyboard.press("Home");
        await tip.getByText("16 Oct 2026").waitFor();
        assert.equal(
          await tip.locator(".od-chart-tooltip-row").count(),
          18,
          "a series without a value for the day is not in the tooltip",
        );
        await page.keyboard.press("Escape");
        await tip.waitFor({ state: "detached" });
        assert.equal(await figure.locator("table tbody tr").count(), 30);

        await checkDaySelection({ chart, figure, name, page, plot, tip });

        // A level that continues is a stacked area, with the same marks.
        const followers = page.getByRole("application", {
          name: "Followers by channel",
        });
        const followersFigure = page.locator("figure.od-chart", {
          has: followers,
        });
        await followers.scrollIntoViewIfNeeded();
        assert.equal(await followers.locator(".od-chart-bar").count(), 0);
        assert.equal(await followers.locator(".od-chart-area").count(), 4);
        const areaBox = await followers.boundingBox();
        // The lowest area at the right half of the chart, near the axis.
        const areaX = areaBox.x + areaBox.width * 0.75;
        // The plot ends 22 pixels above the bottom of the chart.
        const areaY = areaBox.y + areaBox.height - 26;
        await page.mouse.move(areaX, areaY);
        await followersFigure.locator(".od-chart-tooltip").waitFor();
        assert.equal(await followers.locator(".od-chart-point").count(), 4);
        const areaSlot = await under(areaX, areaY);
        assert.equal(areaSlot, "0");
        assert.deepEqual(await marked(followersFigure), ["0"]);
        // The top of the stack is the first value of the day.
        assert.equal(
          await followersFigure
            .locator(".od-chart-tooltip-row .od-chart-key")
            .first()
            .getAttribute("data-slot"),
          "3",
        );
        await audit(page, `${name}-area-chart`);
        // A range of an area gives the change of each series.
        await page.mouse.move(dayX(areaBox, 10), areaY);
        await page.mouse.down();
        await page.mouse.move(dayX(areaBox, 20), areaY, { steps: 4 });
        await followersFigure.locator(".od-chart-selection").waitFor();
        assert.deepEqual(
          await followersFigure
            .locator(".od-chart-tooltip-row b")
            .allTextContents(),
          ["+100", "+100", "+100", "+100"],
        );
        if (screenshots !== null) {
          await followersFigure.screenshot({
            path: join(screenshots, `${name}-area-selection.png`),
          });
        }
        await page.mouse.up();
        assert.equal(
          await page.locator("#selected").textContent(),
          "2026-10-26 2026-11-05",
        );
        await page.mouse.move(0, 0);

        // A chart without values keeps its axis and its day labels.
        for (const emptyName of ["Comments by channel", "Likes by channel"]) {
          const empty = page.getByRole("img", { name: emptyName });
          assert.equal(await empty.locator(".od-chart-bar").count(), 0);
          assert.equal(await empty.locator(".od-chart-axis").count(), 1);
          assert.ok((await empty.locator(".od-chart-tick").count()) >= 4);
          // A narrow chart is lower, but never below 128 pixels.
          assert.ok(
            (await empty.boundingBox()).height >= (width > 500 ? 190 : 128),
          );
        }

        // The period: a preset and the date inputs.
        await page.getByRole("button", { name: "7 days" }).click();
        assert.equal(
          await page.locator("#range").textContent(),
          "2026-11-08 2026-11-14",
        );
        await page.getByLabel("From").fill("2026-11-01");
        assert.equal(
          await page.locator("#range").textContent(),
          "2026-11-01 2026-11-14",
        );

        // The donut chart: one slice for each item with a value. A pointer on a
        // legend row or the arrow keys on the ring mark one item.
        const donut = page.locator("figure.od-donut:not([data-legend])");
        const ring = page.getByRole("img", {
          name: "Follower share: 12,362",
        });
        assert.equal(await ring.locator(".od-donut-slice").count(), 4);
        assert.equal(await donut.locator(".od-donut-legend li").count(), 4);
        const center = donut.locator(".od-donut-value");
        assert.equal(await center.textContent(), "12,362");
        await donut
          .locator(".od-donut-legend li", { hasText: "TikTok" })
          .hover();
        assert.equal(await center.textContent(), "2,050");
        assert.equal(
          await ring
            .locator('[data-item="tiktok"]')
            .getAttribute("data-active"),
          "true",
        );
        assert.equal(
          await ring
            .locator('[data-item="youtube"]')
            .evaluate((node) => getComputedStyle(node).opacity),
          "0.3",
        );
        await page.mouse.move(0, 0);
        assert.equal(await center.textContent(), "12,362");
        await ring.focus();
        await page.keyboard.press("ArrowRight");
        assert.equal(await center.textContent(), "6,200");
        await page.keyboard.press("Escape");
        // A small share stays visible.
        const small = await ring.locator('[data-item="threads"]').boundingBox();
        assert.ok(
          small.width >= 2 && small.height >= 2,
          `${name}: small slice`,
        );
        const ringBox = await donut.locator(".od-donut-ring").boundingBox();
        const legendBox = await donut.locator(".od-donut-legend").boundingBox();
        const tiles = await page
          .locator(".home-sample .od-metrics")
          .boundingBox();
        if ((await donut.boundingBox()).width > 416) {
          // Next to the tiles, the ring fills the height of two rows.
          assert.ok(
            ringBox.height >= tiles.height - 40,
            `${name}: ring height`,
          );
          assert.ok(
            legendBox.x >= ringBox.x + ringBox.width,
            `${name}: beside`,
          );
        } else {
          assert.ok(
            legendBox.y >= ringBox.y + ringBox.height,
            `${name}: below`,
          );
        }
        // Without a visible legend, the ring fills the width of its card.
        const compact = page.locator(".compact-donut");
        const compactRing = await compact
          .locator(".od-donut-ring")
          .boundingBox();
        const compactWidth = await compact.evaluate(
          (node) => node.clientWidth - 32,
        );
        assert.ok(
          Math.abs(compactRing.width - compactWidth) < 1,
          `${name}: compact ring ${String(compactRing.width)} ${String(compactWidth)}`,
        );
        assert.equal(
          await compact.getByRole("list", { name: "Compact share" }).count(),
          1,
        );

        // The ranked posts: one button for each row, the metrics in columns.
        const ranked = page.getByRole("list", { name: "Top posts" });
        const rows = ranked.getByRole("button");
        assert.equal(await rows.count(), 2);
        const firstMetric = async (index) =>
          await rows
            .nth(index)
            .locator(".od-ranked-post-metric")
            .first()
            .boundingBox();
        const [one, two] = [await firstMetric(0), await firstMetric(1)];
        // The values align at the end of the columns, or at the start of the
        // line below the text in a narrow list.
        const narrow = width < 768;
        assert.ok(
          narrow
            ? Math.abs(one.x - two.x) < 1
            : Math.abs(one.x + one.width - (two.x + two.width)) < 1,
          `${name}: columns`,
        );
        const text = await rows
          .nth(0)
          .locator(".od-ranked-post-text")
          .boundingBox();
        if (width < 768)
          assert.ok(one.y >= text.y + text.height - 1, `${name}: wrap`);
        else assert.ok(one.x >= text.x + text.width, `${name}: metrics right`);
        if (screenshots !== null) {
          await page
            .locator(".home-sample")
            .screenshot({ path: join(screenshots, `${name}-donut.png`) });
          await ranked.screenshot({
            path: join(screenshots, `${name}-ranked.png`),
          });
        }
        await rows.nth(1).click();
        assert.equal(await page.locator("#opened").textContent(), "r2");
        await rows.nth(0).focus();
        await page.keyboard.press("Enter");
        assert.equal(await page.locator("#opened").textContent(), "r1");

        // The first cell of a table row opens the record.
        await page.getByRole("button", { name: "Paper Lanterns" }).click();
        assert.equal(await page.locator("#opened").textContent(), "p2");

        assert.deepEqual(errors, []);
        await context.close();
      }),
    ),
  );

  // Touch: a tap shows the values of a day, a second tap selects it, and a
  // drag across selects a range.
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 900 },
  });
  const page = await context.newPage();
  await page.goto(pageUrl);
  const chart = page.getByRole("application", { name: "Views by channel" });
  await chart.scrollIntoViewIfNeeded();
  const box = await chart.boundingBox();
  const x = (day) => dayX(box, day);
  const y = box.y + box.height / 2;
  const selected = page.locator("#selected");
  const tip = page.locator(".od-chart-tooltip");
  await page.touchscreen.tap(x(5), y);
  await tip.getByText("Wed, 21 Oct 2026").waitFor();
  assert.equal(await selected.textContent(), "");
  await page.touchscreen.tap(x(5), y);
  assert.equal(await selected.textContent(), "2026-10-21 2026-10-21");
  const session = await context.newCDPSession(page);
  const touch = (type, pointX) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: pointX === null ? [] : [{ x: pointX, y }],
    });
  await touch("touchStart", x(2));
  for (const day of [3, 4, 5, 6]) await touch("touchMove", x(day));
  await page.locator(".od-chart-selection").first().waitFor();
  await touch("touchEnd", null);
  assert.equal(await selected.textContent(), "2026-10-18 2026-10-22");
  await context.close();
} finally {
  await browser.close();
  rmSync(directory, { recursive: true, force: true });
}
console.log("Community and chart browser checks passed.");
