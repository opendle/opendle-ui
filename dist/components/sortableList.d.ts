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
export declare function sortableTarget(rects: readonly SortableRect[], from: number, offset: number): number;
/**
 * The distance that the items between the source and the target slide: the
 * height of the dragged item and the gap that follows or precedes it.
 */
export declare function sortableShift(rects: readonly SortableRect[], from: number): number;
/** The order after the item at `from` moves to `to`. */
export declare function movedOrder(ids: readonly string[], from: number, to: number): string[];
//# sourceMappingURL=sortableList.d.ts.map