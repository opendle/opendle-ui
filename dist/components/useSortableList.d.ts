import { type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactElement } from "react";
export interface SortableMove {
    readonly id: string;
    readonly from: number;
    readonly to: number;
}
export interface UseSortableListOptions {
    /** The current order. */
    readonly ids: readonly string[];
    /** Receives the complete new order. */
    readonly onReorder: (ids: string[], move: SortableMove) => void;
    /** The name of an item, for the announcements. */
    readonly label: (id: string) => string;
    readonly disabled?: boolean;
    /** The keys that move an item on its handle. The default is `arrows`. */
    readonly keys?: "arrows" | "alt-arrows";
}
export interface SortableItemProps {
    ref: (element: HTMLElement | null) => void;
    style: CSSProperties | undefined;
    "data-sort": "dragging" | "shifting" | undefined;
}
export interface SortableHandleProps {
    onPointerDown: (event: PointerEvent<HTMLElement>) => void;
    onPointerMove: (event: PointerEvent<HTMLElement>) => void;
    onPointerUp: (event: PointerEvent<HTMLElement>) => void;
    onPointerCancel: (event: PointerEvent<HTMLElement>) => void;
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
    onClickCapture: (event: MouseEvent<HTMLElement>) => void;
    "aria-describedby": string;
    "aria-keyshortcuts": string;
}
export interface SortableList {
    /** Spread on each item element. */
    item(id: string): SortableItemProps;
    /** Spread on the element that starts a drag: a handle button, or a whole row button. */
    handle(id: string): SortableHandleProps;
    readonly activeId: string | null;
    /** Hidden instructions (target of aria-describedby) and the polite live region. Render once next to the list. */
    readonly status: ReactElement;
}
/**
 * Drag and keyboard reordering of a vertical list. The dragged item follows
 * the pointer and the items between its source and its slot slide out of the
 * way. A drop or an arrow key on a handle calls `onReorder` one time with the
 * complete new order; the host updates the list in the same event.
 */
export declare function useSortableList({ ids, onReorder, label, disabled, keys, }: UseSortableListOptions): SortableList;
//# sourceMappingURL=useSortableList.d.ts.map