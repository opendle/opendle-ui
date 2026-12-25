import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Conversation,
  ConversationLayout,
  ConversationPost,
  conversationLabels,
  ChartLegend,
  DonutChart,
  InboxList,
  RankedPostList,
  SearchableMultiSelect,
  languageName,
  postEmbed,
  languageOptions,
  StackedBarChart,
  chartSlots,
  chartTicks,
  foldSeries,
  lastDays,
} from "../dist/index.js";
import { textTimes } from "../dist/components/textTimes.js";
import { searchEmoji } from "../dist/components/emojiData.js";

const render = (type, props) =>
  renderToStaticMarkup(React.createElement(type, props));

const message = (id, change = {}) => ({
  id,
  depth: 0,
  authorName: "Mara Keys",
  authorHandle: "@mara.keys",
  avatarUrl: null,
  text: "Hello",
  when: "3 h",
  createdAt: "2026-11-14T09:00:00Z",
  own: false,
  liked: false,
  likeCount: null,
  state: "new",
  canReply: true,
  canLike: true,
  ...change,
});

test("the selected message has the reply box with the mention", () => {
  const markup = render(Conversation, {
    messages: [message("a"), message("b", { authorName: "Jonas" })],
    selectedId: "a",
    mention: (item) => item.authorHandle,
    limit: 2200,
    suggestions: ["Thank you!"],
    onReply: async () => undefined,
  });
  assert.equal(markup.match(/<textarea/g).length, 1);
  assert.match(
    markup,
    /aria-label="Reply to Mara Keys"[^>]*>@mara\.keys <\/textarea>/,
  );
  assert.match(markup, /11 \/ 2,200/);
  assert.match(markup, />Thank you!<\/button>/);
});

test("a message shows only the actions that the host and the network permit", () => {
  const own = render(Conversation, {
    messages: [message("a", { own: true })],
    onReply: async () => undefined,
    onLike: () => undefined,
    onIgnore: () => undefined,
  });
  assert.doesNotMatch(own, /od-message-action/);
  const readOnly = render(Conversation, {
    messages: [message("a", { likeCount: 4 })],
  });
  assert.doesNotMatch(readOnly, /<button/);
  assert.match(readOnly, /data-static="true"/);
  const noLike = render(Conversation, {
    messages: [message("a", { canLike: false, canReply: false })],
    onReply: async () => undefined,
    onLike: () => undefined,
    onIgnore: () => undefined,
  });
  assert.doesNotMatch(noLike, /aria-label="Like"|>Reply</);
  assert.match(noLike, /aria-label="Ignore"/);
});

test("the ignore button of a message with a reply box is next to the send button", () => {
  const markup = render(Conversation, {
    messages: [message("a"), message("b"), message("c", { state: "replied" })],
    selectedId: "a",
    onReply: async () => undefined,
    onIgnore: () => undefined,
  });
  assert.doesNotMatch(markup, /aria-label="Ignore"/);
  assert.match(
    markup,
    /class="od-button od-button-secondary od-reply-ignore"[^>]*>.*Ignore<\/span><\/button><button[^>]*class="od-button od-button-primary od-reply-send"/,
  );
  const replied = render(Conversation, {
    messages: [message("c", { state: "replied" })],
    selectedId: "c",
    onReply: async () => undefined,
    onIgnore: () => undefined,
  });
  assert.match(replied, /od-reply-send/);
  assert.doesNotMatch(replied, /od-reply-ignore|aria-label="Ignore"/);
});

test("the name of an author with a page is a link", () => {
  const html = render(Conversation, {
    messages: [
      message("a", { authorUrl: "https://x.com/mara" }),
      message("b", { authorName: "Ann" }),
    ],
  });
  assert.match(
    html,
    /<strong><a class="od-message-author" href="https:\/\/x.com\/mara" rel="noreferrer" target="_blank">Mara Keys<\/a><\/strong>/,
  );
  assert.match(html, /<strong>Ann<\/strong>/);
});

test("the title of a post with an address is a link", () => {
  const linked = render(ConversationPost, {
    network: "x",
    title: "Launch",
    url: "https://x.com/s/1",
  });
  assert.match(
    linked,
    /<strong class="od-conversation-post-title"><a href="https:\/\/x.com\/s\/1" rel="noreferrer" target="_blank">Launch<\/a><\/strong>/,
  );
  const plain = render(ConversationPost, { network: "x", title: "Launch" });
  assert.match(
    plain,
    /<strong class="od-conversation-post-title">Launch<\/strong>/,
  );
});

test("a translation shows below the text in its language", () => {
  const markup = render(Conversation, {
    messages: [
      message("a", {
        text: "Hola",
        translation: { text: "Hello", language: "en" },
      }),
    ],
  });
  assert.match(
    markup,
    /<p class="od-message-text">Hola<\/p><p class="od-message-translation" lang="en">Hello<\/p>/,
  );
});

test("language options have English names, native names and extra tags", () => {
  const options = languageOptions(["x-test"]);
  const french = options.find((option) => option.value === "fr");
  assert.equal(french?.label, "French");
  assert.equal(french?.description, "français");
  assert.equal(
    options.find((option) => option.value === "en")?.description,
    undefined,
  );
  assert.ok(options.some((option) => option.value === "x-test"));
  assert.equal(languageName("de"), "German");
});

test("a searchable multiple select shows the choices as removable chips", () => {
  const markup = render(SearchableMultiSelect, {
    label: "Languages",
    value: ["fr"],
    onChange: () => undefined,
    options: [
      { value: "en", label: "English" },
      { value: "fr", label: "French" },
    ],
    removeLabel: "Remove",
  });
  assert.match(
    markup,
    /<ul aria-label="Languages" class="od-multi-select-values">/,
  );
  assert.match(markup, /French<button aria-label="Remove: French"/);
  const none = render(SearchableMultiSelect, {
    label: "Languages",
    value: [],
    onChange: () => undefined,
    options: [],
    removeLabel: "Remove",
  });
  assert.doesNotMatch(none, /<ul/);
});

test("InboxList marks the selected row and shows the empty text", () => {
  const item = {
    id: "a",
    network: "instagram",
    authorName: "Mara",
    avatarUrl: null,
    text: "Hello",
    when: "3 h",
    createdAt: "2026-11-14T09:00:00Z",
    href: "/community/a",
  };
  const markup = render(InboxList, {
    items: [item],
    selectedId: "a",
    label: "Inbox",
    empty: "No messages",
  });
  assert.match(
    markup,
    /aria-current="true" class="od-inbox-row" href="\/community\/a"/,
  );
  assert.doesNotMatch(markup, /od-inbox-status/);
  assert.match(
    render(InboxList, {
      items: [{ ...item, status: "Replied" }],
      label: "Search",
      empty: "No messages",
    }),
    /<strong>Mara<\/strong><span class="od-inbox-status">Replied<\/span><time/,
  );
  assert.equal(
    render(InboxList, { items: [], label: "Inbox", empty: "No messages" }),
    '<p class="od-inbox-empty">No messages</p>',
  );
});

test("chart ticks are round and include the maximum", () => {
  assert.deepEqual(chartTicks(0), [0, 1]);
  assert.deepEqual(chartTicks(7), [0, 2, 4, 6, 8]);
  assert.deepEqual(chartTicks(820), [0, 250, 500, 750, 1000]);
});

test("the series without a colour become one neutral series", () => {
  const series = Array.from({ length: 20 }, (_, slot) => ({
    id: `s${String(slot)}`,
    label: `S${String(slot)}`,
    slot,
    values: [slot, null],
  }));
  assert.equal(chartSlots, 18);
  assert.deepEqual(
    foldSeries(series.slice(0, 18), "Other"),
    series.slice(0, 18),
  );
  const folded = foldSeries(series, "Other");
  assert.equal(folded.length, 19);
  assert.deepEqual(folded[18], {
    id: "other",
    label: "Other",
    slot: 18,
    values: [37, null],
  });
  // A filter that removes a series does not move the colours of the others.
  assert.deepEqual(
    foldSeries([series[3], series[17]], "Other").map((entry) => entry.slot),
    [3, 17],
  );
});

test("StackedBarChart gives each of 18 series its own colour slot", () => {
  const series = Array.from({ length: 19 }, (_, slot) => ({
    id: `s${String(slot)}`,
    label: `S${String(slot)}`,
    slot,
    values: [1],
  }));
  const markup = render(StackedBarChart, {
    label: "Views",
    days: ["2026-11-14"],
    series,
  });
  const slots = [...markup.matchAll(/od-chart-swatch" data-slot="(\d+)"/g)];
  assert.deepEqual(
    slots.map((slot) => Number(slot[1])),
    Array.from({ length: 19 }, (_, slot) => slot),
  );
  assert.match(markup, /data-slot="18"><\/i><span class="od-chart-name">Other/);
  assert.doesNotMatch(markup, />S18</);
});

test("StackedBarChart days are selectable only with onSelectDays", () => {
  const props = {
    label: "Views",
    locale: "en-GB",
    days: ["2026-11-13", "2026-11-14"],
    series: [{ id: "a", label: "YouTube", slot: 0, values: [10, 20] }],
  };
  const still = render(StackedBarChart, props);
  assert.match(still, /<svg aria-label="Views"[^>]*role="img"/);
  assert.doesNotMatch(still, /aria-describedby|data-selectable/);
  const selectable = render(StackedBarChart, {
    ...props,
    onSelectDays: () => undefined,
  });
  const id = selectable.match(/aria-describedby="([^"]+)"/)?.[1];
  assert.ok(id);
  assert.match(
    selectable,
    /<svg [^>]*data-selectable="true"[^>]*role="application"/,
  );
  // The description gives the period of the chart.
  assert.match(
    selectable,
    new RegExp(
      `<span class="od-visually-hidden" id="${id}">13\\s?–\\s?14 Nov 2026<`,
    ),
  );
  // The table of all values stays.
  assert.match(selectable, /<caption>Views<\/caption>/);
});

test("StackedBarChart has a legend and a table with all values", () => {
  const markup = render(StackedBarChart, {
    label: "Views",
    days: ["2026-11-13", "2026-11-14"],
    series: [
      { id: "a", label: "YouTube", slot: 0, total: "30", values: [10, 20] },
      { id: "b", label: "X", slot: 1, values: [null, 5] },
    ],
  });
  assert.match(markup, /<svg aria-label="Views"/);
  assert.equal(markup.match(/class="od-chart-bar"/g).length, 3);
  assert.match(markup, /YouTube<\/span><b>30<\/b>/);
  // One line between two segments of a bar, and none on a short segment.
  assert.equal(markup.match(/class="od-chart-separator"/g).length, 1);
  assert.doesNotMatch(
    render(StackedBarChart, {
      label: "Views",
      legend: false,
      days: ["2026-11-14"],
      series: [
        { id: "a", label: "YouTube", slot: 0, values: [10] },
        { id: "b", label: "X", slot: 1, values: [5] },
      ],
    }),
    /od-chart-legend/,
  );
  assert.match(
    markup,
    /<th scope="row">2026-11-14<\/th><td>20<\/td><td>5<\/td><td>25<\/td>/,
  );
});

test("an area chart stacks a level that continues", () => {
  const markup = render(StackedBarChart, {
    label: "Followers",
    variant: "area",
    days: ["2026-11-12", "2026-11-13", "2026-11-14"],
    series: [
      { id: "a", label: "YouTube", slot: 0, values: [100, null, 120] },
      { id: "b", label: "X", slot: 1, values: [null, 50, 60] },
    ],
  });
  assert.doesNotMatch(markup, /od-chart-bar/);
  assert.equal(markup.match(/class="od-chart-area"/g).length, 2);
  assert.equal(markup.match(/class="od-chart-line"/g).length, 2);
  assert.match(markup, /data-variant="area"/);
  // The table keeps the values that the host gave.
  assert.match(
    markup,
    /<th scope="row">2026-11-13<\/th><td><\/td><td>50<\/td><td>150<\/td>/,
  );
});

test("a preset range ends at the current day", () => {
  assert.deepEqual(lastDays("2026-11-14", 30), {
    from: "2026-10-16",
    to: "2026-11-14",
  });
  assert.deepEqual(lastDays("2026-03-01", 1), {
    from: "2026-03-01",
    to: "2026-03-01",
  });
});

test("ChartLegend names each series with its colour slot", () => {
  const markup = render(ChartLegend, {
    label: "Channels",
    items: [{ id: "a", label: "YouTube", slot: 2 }],
  });
  assert.match(markup, /<ul aria-label="Channels"/);
  assert.match(
    markup,
    /data-slot="2"><\/i><span class="od-chart-name">YouTube<\/span><\/li>/,
  );
});

test("DonutChart draws one slice for each item with a value", () => {
  const markup = render(DonutChart, {
    label: "Followers by channel",
    formatValue: String,
    totalLabel: "followers",
    items: [
      { id: "a", label: "YouTube", value: 750, slot: 0 },
      { id: "b", label: "Bluesky", value: 0, slot: 1 },
      { id: "c", label: "X", value: 247, slot: 2 },
      { id: "d", label: "Threads", value: 3, slot: 3 },
    ],
  });
  const slices = [...markup.matchAll(/<path class="od-donut-slice"[^>]*>/g)];
  assert.deepEqual(
    slices.map((slice) => slice[0].match(/data-slot="(\d)"/)?.[1]),
    ["0", "2", "3"],
  );
  assert.doesNotMatch(markup, /Bluesky/);
  assert.match(markup, /aria-label="Followers by channel: 1000"/);
  assert.match(markup, /<strong class="od-donut-value">1000<\/strong>/);
  assert.match(markup, /<span class="od-donut-caption">followers<\/span>/);
  assert.match(
    markup,
    /YouTube<\/span><b class="od-donut-amount">750<\/b><span class="od-donut-percent">75%<\/span>/,
  );
  // A small share keeps its true percentage.
  assert.match(markup, /<span class="od-donut-percent">0.3%<\/span>/);
});

test("DonutChart draws a full ring for one item and folds the others", () => {
  const one = render(DonutChart, {
    label: "Followers",
    items: [{ id: "a", label: "YouTube", value: 5, slot: 4 }],
  });
  assert.match(one, /<circle class="od-donut-slice"[^>]*data-slot="4"/);
  assert.doesNotMatch(one, /<path/);
  assert.match(one, /<span class="od-donut-percent">100%<\/span>/);
  const folded = render(DonutChart, {
    label: "Followers",
    otherLabel: "Others",
    items: [
      { id: "a", label: "YouTube", value: 5, slot: 0 },
      { id: "b", label: "X", value: 2, slot: 18 },
      { id: "c", label: "Threads", value: 3, slot: 21 },
    ],
  });
  assert.match(
    folded,
    /data-slot="18"[^>]*><\/i><span class="od-chart-name">Others<\/span><b class="od-donut-amount">5<\/b>/,
  );
  assert.doesNotMatch(folded, /Threads/);
});

test("DonutChart as a bar stacks the items and names them by icon", () => {
  const markup = render(DonutChart, {
    label: "Followers by channel",
    formatValue: String,
    shape: "bar",
    totalLabel: "followers",
    items: [
      { id: "a", label: "YouTube", value: 750, slot: 0 },
      {
        id: "b",
        label: "Bluesky",
        value: 250,
        slot: 1,
        icon: React.createElement("i", { className: "mark" }),
      },
    ],
  });
  assert.match(markup, /<figure [^>]*data-shape="bar"/);
  assert.doesNotMatch(markup, /<svg/);
  assert.match(
    markup,
    /<div class="od-donut-bar" aria-label="Followers by channel: 1000" role="img" tabindex="0">/,
  );
  const slices = [...markup.matchAll(/<span class="od-donut-slice"[^>]*>/g)];
  assert.deepEqual(
    slices.map((slice) => slice[0].match(/flex-grow:(\d+)/)?.[1]),
    ["750", "250"],
  );
  assert.match(markup, /<strong class="od-donut-value">1000<\/strong>/);
  // An item with an icon shows the icon and the percentage only.
  assert.match(
    markup,
    /<i class="mark"><\/i><span class="od-chart-name od-visually-hidden">Bluesky<\/span><b class="od-donut-amount od-visually-hidden">250<\/b><span class="od-donut-percent">25%<\/span>/,
  );
  assert.match(markup, /<span class="od-chart-name">YouTube<\/span>/);
});

test("DonutChart without a legend keeps the values for screen readers", () => {
  const markup = render(DonutChart, {
    label: "Followers",
    legend: false,
    items: [{ id: "a", label: "YouTube", value: 5, slot: 0 }],
  });
  assert.match(markup, /<figure [^>]*data-legend="hidden"/);
  assert.match(
    markup,
    /<ul aria-label="Followers" class="od-donut-legend od-visually-hidden"/,
  );
  assert.match(markup, /YouTube<\/span><b class="od-donut-amount">5<\/b>/);
});

test("RankedPostList shows the posts in order and marks the sort metric", () => {
  const metrics = (views, likes) => [
    { id: "views", label: "Views", value: views },
    { id: "likes", label: "Likes", value: likes },
  ];
  const markup = render(RankedPostList, {
    label: "Top posts",
    activeMetric: "likes",
    empty: "No posts",
    onOpen: () => undefined,
    items: [
      {
        id: "a",
        title: "Low Tide",
        network: "youtube",
        channel: "Main channel",
        at: "2026-11-14T09:00:00Z",
        previewUrl: "/a.jpg",
        video: true,
        metrics: metrics("1.2K", "320"),
      },
      {
        id: "b",
        title: "Take Me With You",
        network: "bluesky",
        channel: "vincent.music",
        at: "2026-11-12T09:00:00Z",
        previewUrl: null,
        metrics: metrics("900", "41"),
      },
    ],
  });
  assert.match(
    markup,
    /<ol aria-label="Top posts" class="od-ranked-post-list"/,
  );
  assert.match(markup, /--od-ranked-metrics:2/);
  const rows = [...markup.matchAll(/<li>(.*?)<\/li>/g)].map((row) => row[1]);
  assert.equal(rows.length, 2);
  assert.match(rows[0], /^<button class="od-ranked-post" type="button">/);
  assert.match(rows[0], /od-ranked-post-rank">1<.*Low Tide.*Main channel/);
  assert.match(rows[1], /od-ranked-post-rank">2<.*Take Me With You/);
  assert.match(
    rows[0],
    /data-video="true"><img alt="" loading="lazy" src="\/a.jpg"/,
  );
  // Without a picture, the media shows the network.
  assert.match(
    rows[1],
    /od-ranked-post-media"[^>]*><span aria-hidden="true" class="od-network"[^>]*data-network="bluesky"/,
  );
  assert.match(
    rows[0],
    /<time class="od-relative-time" dateTime="2026-11-14T09:00:00.000Z" title="[^"]+">/,
  );
  assert.match(
    rows[0],
    /data-active="false"><b>1.2K<\/b><span>Views<\/span><\/span><span class="od-ranked-post-metric" data-active="true"><b>320<\/b><span>Likes<\/span>/,
  );
  const none = render(RankedPostList, {
    label: "Top posts",
    empty: "No posts",
    items: [],
    onOpen: () => undefined,
  });
  assert.match(none, /<p class="od-list-empty">No posts<\/p>/);
  assert.doesNotMatch(none, /<ol/);
});

test("the emoji search matches the start of each word", () => {
  assert.ok(searchEmoji("music").includes("🎵"));
  assert.ok(searchEmoji("hea lov").includes("🧡"));
  assert.ok(!searchEmoji("heart").includes("🎵"));
  assert.deepEqual(searchEmoji("no-such-emoji"), []);
  assert.ok(searchEmoji(" ").length > 100);
});

test("the emoji search covers all categories", () => {
  for (const [query, emoji] of [
    ["yawn", "🥱"],
    ["woman techn", "👩‍💻"],
    ["otter", "🦦"],
    ["broccoli", "🥦"],
    ["airplane", "✈️"],
    ["badminton", "🏸"],
    ["stethoscope", "🩺"],
    ["recycling", "♻️"],
    ["flag france", "🇫🇷"],
    ["  POLAR   BEAR  ", "🐻‍❄️"],
  ]) {
    assert.ok(searchEmoji(query).includes(emoji), query);
  }
});

test("the emoji grid has a broad list without duplicates", () => {
  const emoji = searchEmoji("");
  assert.ok(emoji.length > 1900);
  assert.equal(new Set(emoji).size, emoji.length);
  assert.equal(emoji[0], "🧡");
});

test("InboxList keeps host groups under the post of each group", () => {
  const item = (id, network) => ({
    id,
    network,
    authorName: "Mara",
    avatarUrl: null,
    text: `Comment ${id}`,
    context: "Duplicate context",
    when: "3 h",
    createdAt: "2026-11-14T09:00:00Z",
    href: `/community/${id}`,
  });
  const markup = render(InboxList, {
    items: [],
    groups: [
      {
        id: "post-b",
        title: "Most recent post",
        thumbnailUrl: "/picture.jpg",
        items: [item("b", "youtube"), item("c", "facebook")],
      },
      { id: "post-a", title: "Older post", items: [item("a", "youtube")] },
    ],
    selectedId: "c",
    label: "Inbox",
    empty: "No messages",
  });
  assert.equal(markup.match(/class="od-inbox-group"/g).length, 2);
  assert.equal(markup.match(/class="od-inbox-group-comments"/g).length, 2);
  assert.equal(markup.match(/class="od-inbox-row"/g).length, 3);
  assert.ok(markup.indexOf("Most recent post") < markup.indexOf("Older post"));
  assert.match(markup, /class="od-inbox-group-post" href="\/community\/b"/);
  assert.match(markup, /src="\/picture.jpg"/);
  assert.match(
    markup,
    /aria-current="true" class="od-inbox-row" href="\/community\/c"/,
  );
  assert.doesNotMatch(markup, /Duplicate context/);
  assert.match(
    render(InboxList, {
      items: [item("a", "youtube")],
      groups: [],
      label: "Inbox",
      empty: "No messages",
    }),
    /No messages/,
  );
});

test("InboxList asks for older messages of the groups that have more", () => {
  const item = {
    id: "a",
    network: "youtube",
    authorName: "Mara",
    avatarUrl: null,
    text: "Hello",
    when: "3 h",
    createdAt: "2026-11-14T09:00:00Z",
    href: "/community/a",
  };
  const onLoadMore = () => undefined;
  const markup = render(InboxList, {
    items: [],
    groups: [
      { id: "post", title: "Post", items: [item], onLoadMore },
      { id: "mention", items: [item], onLoadMore },
      { id: "short", title: "Short", items: [item] },
    ],
    groupMoreLabel: "More of this post",
    label: "Inbox",
    empty: "No messages",
  });
  assert.equal(
    markup.match(/<button[^>]*>More of this post<\/button>/g).length,
    2,
  );
});

test("saved replies and host message actions are available in the conversation", () => {
  const markup = render(Conversation, {
    messages: [message("a")],
    selectedId: "a",
    onReply: async () => undefined,
    savedReplies: [
      { id: "thanks", name: "Thank you", text: "Thanks for listening" },
    ],
    messageActions: () =>
      React.createElement("button", { type: "button" }, "Hide"),
  });
  assert.doesNotMatch(markup, /<select/);
  assert.match(
    markup,
    /<button[^>]*aria-expanded="false"[^>]*aria-label="Saved replies"/,
  );
  assert.match(markup, />Hide<\/button>/);
});

test("a reply box with two accounts has a menu that names the first account", () => {
  const accounts = [
    { id: "main", name: "Studio", avatarUrl: null },
    { id: "artist", name: "Elise", avatarUrl: "/elise.png" },
  ];
  const markup = render(Conversation, {
    messages: [message("a")],
    selectedId: "a",
    replyAccounts: accounts,
    onReply: async () => undefined,
  });
  assert.match(markup, /class="od-action-menu od-reply-account"/);
  assert.match(markup, /aria-label="Reply as Studio"/);
  assert.match(markup, /class="od-avatar" data-shape="circle"/);
  const single = render(Conversation, {
    messages: [message("a")],
    selectedId: "a",
    replyAccounts: accounts.slice(0, 1),
    onReply: async () => undefined,
  });
  assert.doesNotMatch(single, /od-reply-account/);
});

test("Conversation links each message with a network address", () => {
  const markup = render(Conversation, {
    messages: [
      { ...message("a"), url: "https://x.com/mara/status/1" },
      { ...message("b"), own: true, url: "https://x.com/band/status/2" },
      { ...message("c"), url: null },
    ],
    labels: { ...conversationLabels, open: "Open on X" },
  });
  assert.equal(markup.match(/class="od-message-link"/g)?.length, 2);
  assert.match(
    markup,
    /<a aria-label="Open on X" class="od-message-link" href="https:\/\/x\.com\/mara\/status\/1" rel="noreferrer" target="_blank" title="Open on X">/,
  );
  assert.match(
    markup,
    /href="https:\/\/x\.com\/band\/status\/2" rel="noreferrer" target="_blank" title="Open on X"/,
  );
});

test("Conversation restores a saved reply draft instead of the default mention prefix", () => {
  const restored = render(Conversation, {
    messages: [message("a")],
    selectedId: "a",
    mention: (item) => item.authorHandle,
    replyDraft: (id) => (id === "a" ? "@mara.keys Working on it!" : ""),
    onReply: async () => undefined,
  });
  assert.match(
    restored,
    /aria-label="Reply to Mara Keys"[^>]*>@mara\.keys Working on it!<\/textarea>/,
  );
  const mentionOnly = render(Conversation, {
    messages: [message("a")],
    selectedId: "a",
    mention: (item) => item.authorHandle,
    replyDraft: () => "@mara.keys",
    onReply: async () => undefined,
  });
  assert.match(
    mentionOnly,
    /aria-label="Reply to Mara Keys"[^>]*>@mara\.keys <\/textarea>/,
  );
});

test("InboxList renders a group without a post card when title and thumbnail are absent", () => {
  const mention = {
    id: "m1",
    network: "x",
    authorName: "Mara",
    avatarUrl: null,
    text: "@band hello",
    context: "Mention",
    when: "2 d",
    createdAt: "2026-11-14T09:00:00Z",
    href: "/community/m1",
  };
  const markup = render(InboxList, {
    items: [],
    groups: [
      {
        id: "mention-1",
        title: null,
        label: "Mara",
        items: [mention],
      },
    ],
    selectedId: "m1",
    label: "Inbox",
    empty: "No messages",
  });
  assert.equal(markup.match(/class="od-inbox-group"/g)?.length, 1);
  assert.doesNotMatch(markup, /od-inbox-group-post/);
  assert.doesNotMatch(markup, /od-inbox-group-comments/);
  assert.match(markup, /class="od-inbox-context">Mention<\/span>/);
  assert.match(
    markup,
    /aria-current="true" class="od-inbox-row" href="\/community\/m1"/,
  );
});

test("a post with many messages can hide them, except the selected one", () => {
  const item = (id) => ({
    id,
    network: "youtube",
    authorName: "Mara",
    avatarUrl: null,
    text: `Comment ${id}`,
    when: "3 h",
    createdAt: "2026-11-14T09:00:00Z",
    href: `/community/${id}`,
  });
  const list = (open, selectedId = null) =>
    render(InboxList, {
      items: [],
      groups: [
        {
          id: "post",
          title: "Post",
          count: "40",
          countLabel: "40 messages",
          items: [item("a"), item("b")],
          onLoadMore: () => undefined,
          onToggle: () => undefined,
          open,
        },
      ],
      selectedId,
      label: "Inbox",
      empty: "No messages",
    });
  const closed = list(false);
  assert.match(closed, /<button[^>]*aria-expanded="false"/);
  assert.match(closed, /40 messages/);
  assert.doesNotMatch(closed, /od-inbox-row|Show more/);
  const selected = list(false, "b");
  assert.equal(selected.match(/class="od-inbox-row"/g).length, 1);
  assert.match(selected, /Comment b/);
  const open = list(true);
  assert.match(open, /<button[^>]*aria-expanded="true"/);
  assert.equal(open.match(/class="od-inbox-row"/g).length, 2);
  assert.match(open, /Show more/);
});

test("a post loads the player of a network only after a click", () => {
  const markup = render(ConversationLayout, {
    post: React.createElement(ConversationPost, {
      network: "youtube",
      title: "Launch",
      media: [{ type: "embed", src: "https://player.example/1" }],
    }),
    children: "Messages",
  });
  assert.match(markup, /aria-label="Play video"/);
  assert.doesNotMatch(markup, /iframe|player\.example/);
  assert.match(markup, /od-conversation-messages">Messages</);
});

test("postEmbed knows the players of public post addresses", () => {
  const src = (url) => postEmbed(url)?.src ?? null;
  const youtube =
    "https://www.youtube-nocookie.com/embed/jNQXAC9IVRw?autoplay=1&playsinline=1&rel=0";
  for (const url of [
    "https://www.youtube.com/watch?v=jNQXAC9IVRw&lc=abc",
    "https://www.youtube.com/shorts/jNQXAC9IVRw",
    "https://m.youtube.com/live/jNQXAC9IVRw",
    "https://youtu.be/jNQXAC9IVRw?t=4",
  ])
    assert.equal(src(url), youtube);
  for (const url of [
    "https://tiktok.com/@a.b/video/6718335390845095173",
    "https://www.tiktok.com/@a/video/6718335390845095173?utm_source=x",
  ])
    assert.equal(
      src(url),
      "https://www.tiktok.com/player/v1/6718335390845095173?autoplay=1&rel=0",
    );
  assert.equal(
    src("https://www.instagram.com/reel/C_a-1/"),
    "https://www.instagram.com/reel/C_a-1/embed/",
  );
  assert.equal(postEmbed("https://www.instagram.com/p/C_a-1/").video, false);
  assert.equal(
    new URL(src("https://www.facebook.com/reel/123/")).searchParams.get("href"),
    "https://www.facebook.com/reel/123/",
  );
  assert.equal(
    src("https://x.com/i/web/status/20"),
    "https://platform.twitter.com/embed/Tweet.html?id=20&dnt=true",
  );
  for (const url of [
    null,
    "",
    "not an address",
    "http://www.youtube.com/watch?v=jNQXAC9IVRw",
    "https://www.youtube.com/watch?v=../evil",
    "https://www.youtube.com/@channel",
    "https://youtube.com.evil.example/watch?v=jNQXAC9IVRw",
    "https://www.facebook.com/page/posts/123",
    "https://www.threads.com/@a/post/b",
  ])
    assert.equal(postEmbed(url), null, String(url));
});

test("a time in a message plays the video from that second", () => {
  const times = (text, duration) =>
    textTimes(text, duration)
      .filter((part) => part.seconds !== undefined)
      .map((part) => [part.text, part.seconds]);
  assert.deepEqual(times("0:42 and (1:05), then 1:02:03!"), [
    ["0:42", 42],
    ["1:05", 65],
    ["1:02:03", 3723],
  ]);
  assert.deepEqual(times("From 0:42-0:55."), [
    ["0:42", 42],
    ["0:55", 55],
  ]);
  assert.deepEqual(times("0:42,1:05"), [
    ["0:42", 42],
    ["1:05", 65],
  ]);
  for (const text of [
    "See you at 10:30 pm",
    "10:30am",
    "A 16:9 video",
    "1:75",
    "2026-11-14T09:00:00Z",
    "12:30:99",
    "0:42.5",
  ])
    assert.deepEqual(times(text), [], text);
  assert.deepEqual(times("0:42, at 20:15", 258), [["0:42", 42]]);
  const text = "At 0:42 and 1:05 it peaks";
  assert.equal(
    textTimes(text)
      .map((part) => part.text)
      .join(""),
    text,
  );

  const messages = [message("a", { text })];
  const markup = render(Conversation, {
    messages,
    onPlayFrom: () => undefined,
  });
  assert.match(
    markup,
    /At <button aria-label="Play from 0:42"[^>]*>0:42<\/button> and /,
  );
  assert.doesNotMatch(render(Conversation, { messages }), /od-message-time/);
});
