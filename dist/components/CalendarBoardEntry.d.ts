import type { ReactNode } from "react";
import type { CalendarBoardLabels, CalendarItem } from "./calendarItems.js";
import type { CalendarEntryDrag } from "./useCalendarDrag.js";
/** The board facts that a custom entry of `CalendarBoard.renderItem` uses. */
export interface CalendarItemRenderContext {
    /**
     * The drag handlers of a movable entry. Put `onStart` on `onDragStart` and
     * `onEnd` on `onDragEnd` of the draggable root of the custom entry.
     */
    readonly drag: CalendarEntryDrag | undefined;
    /** The time of the entry, already formatted. */
    readonly time: string;
    /** `row` in the timeline, `card` in the month and week views. */
    readonly layout: "card" | "row";
}
/**
 * Draws a custom entry of the host. Return `undefined` to show the standard
 * entry of the board.
 */
export type CalendarItemRenderer = (item: CalendarItem, context: CalendarItemRenderContext) => ReactNode;
interface CalendarBoardEntryProps {
    readonly item: CalendarItem;
    readonly drag?: CalendarEntryDrag | undefined;
    readonly time: string;
    readonly layout?: "card" | "row";
    readonly labels: CalendarBoardLabels;
    readonly onSelect: (item: CalendarItem) => void;
    readonly renderItem: CalendarItemRenderer | undefined;
}
/** One entry of the board: the custom entry of the host, else the standard one. */
export declare function CalendarBoardEntry({ drag, item, labels, layout, onSelect, renderItem, time, }: CalendarBoardEntryProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=CalendarBoardEntry.d.ts.map