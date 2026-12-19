/** The vertical bounds of one list item, in viewport pixels. */
export interface SortableRect {
  readonly top: number;
  readonly bottom: number;
}

/**
 * The slot of a dragged item. `rects` are the item bounds at the start of the
 * drag, `from` is the index of the dragged item, and `offset` is its vertical
 * movement. The slot is the item whose middle is nearest to the middle of the
 * dragged item, so items of different heights work.
 */
export function sortableTarget(
  rects: readonly SortableRect[],
  from: number,
  offset: number,
): number {
  const source = rects[from];
  if (source === undefined) return from;
  const centre = (source.top + source.bottom) / 2 + offset;
  let target = from;
  let nearest = Math.abs(offset);
  for (const [index, rect] of rects.entries()) {
    const distance = Math.abs((rect.top + rect.bottom) / 2 - centre);
    if (distance < nearest) {
      nearest = distance;
      target = index;
    }
  }
  return target;
}

/**
 * The distance that the items between the source and the target slide: the
 * height of the dragged item and the gap that follows or precedes it.
 */
export function sortableShift(
  rects: readonly SortableRect[],
  from: number,
): number {
  const source = rects[from];
  if (source === undefined) return 0;
  const next = rects[from + 1];
  if (next !== undefined) return next.top - source.top;
  const previous = rects[from - 1];
  if (previous !== undefined) return source.bottom - previous.bottom;
  return source.bottom - source.top;
}

/** The order after the item at `from` moves to `to`. */
export function movedOrder(
  ids: readonly string[],
  from: number,
  to: number,
): string[] {
  const order = [...ids];
  const [moved] = order.splice(from, 1);
  if (moved !== undefined) order.splice(to, 0, moved);
  return order;
}
