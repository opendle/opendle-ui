import { strict as assert } from "node:assert";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { useSortableList } from "../dist/index.js";
import {
  movedOrder,
  sortableShift,
  sortableTarget,
} from "../dist/components/sortableList.js";

// Items of 40, 56, 40 and 56 px with a 4 px gap.
const rects = [
  { top: 0, bottom: 40 },
  { top: 44, bottom: 100 },
  { top: 104, bottom: 144 },
  { top: 148, bottom: 204 },
];

test("the slot is the item whose middle is nearest, for any item height", () => {
  assert.equal(sortableTarget(rects, 0, 0), 0);
  assert.equal(sortableTarget(rects, 0, 25), 0);
  assert.equal(sortableTarget(rects, 0, 27), 1);
  assert.equal(sortableTarget(rects, 0, 500), 3);
  assert.equal(sortableTarget(rects, 3, -25), 3);
  assert.equal(sortableTarget(rects, 3, -30), 2);
  assert.equal(sortableTarget(rects, 3, -500), 0);
  assert.equal(sortableTarget(rects, 9, 10), 9);
});

test("the items between source and slot slide by the dragged item and its gap", () => {
  assert.equal(sortableShift(rects, 0), 44);
  assert.equal(sortableShift(rects, 1), 60);
  assert.equal(sortableShift(rects, 3), 60);
  assert.equal(sortableShift([{ top: 10, bottom: 30 }], 0), 20);
});

test("a move gives the complete new order", () => {
  assert.deepEqual(movedOrder(["a", "b", "c", "d"], 0, 2), [
    "b",
    "c",
    "a",
    "d",
  ]);
  assert.deepEqual(movedOrder(["a", "b", "c", "d"], 3, 1), [
    "a",
    "d",
    "b",
    "c",
  ]);
});

function List({ keys }) {
  const sortable = useSortableList({
    ids: ["a", "b"],
    keys,
    label: (id) => id,
    onReorder() {},
  });
  return React.createElement(
    "div",
    null,
    React.createElement(
      "ol",
      null,
      ["a", "b"].map((id) =>
        React.createElement(
          "li",
          { key: id, ...sortable.item(id) },
          React.createElement("button", sortable.handle(id), id),
        ),
      ),
    ),
    sortable.status,
  );
}

test("handles name their keys and describe them in the instructions", () => {
  for (const [keys, shortcuts] of [
    [undefined, "ArrowUp ArrowDown"],
    ["alt-arrows", "Alt+ArrowUp Alt+ArrowDown"],
  ]) {
    const markup = renderToStaticMarkup(React.createElement(List, { keys }));
    const described = [...markup.matchAll(/aria-describedby="([^"]+)"/g)];
    assert.equal(described.length, 2);
    assert.match(markup, new RegExp(`id="${described[0][1]}"`));
    assert.equal(
      markup.split(`aria-keyshortcuts="${shortcuts}"`).length - 1,
      2,
    );
    assert.match(markup, /aria-live="polite"/);
    assert.doesNotMatch(markup, /data-sort|style=/);
  }
});
