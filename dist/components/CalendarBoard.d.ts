import { type DragEvent } from "react";
import { type CalendarMode } from "./calendarDates.js";
import { type CalendarItemRenderer } from "./CalendarBoardEntry.js";
import { type CalendarBoardLabels, type CalendarItem } from "./calendarItems.js";
export interface CalendarBoardProps {
    readonly mode: CalendarMode;
    /** A `YYYY-MM-DD` day in the month or week to show. */
    readonly anchor: string;
    /** Scroll through consecutive weeks in month view. */
    readonly continuousMonth?: boolean;
    /** The first and last rendered days (inclusive) of a continuous month grid. */
    readonly onMonthRangeChange?: (first: string, last: string) => void;
    /** The current `YYYY-MM-DD` day. */
    readonly today: string;
    readonly items: readonly CalendarItem[];
    readonly onSelect: (item: CalendarItem) => void;
    /** The host permits this entry to move. Only future entries can move unless `allowPastMove` is set. */
    readonly canMove?: (item: CalendarItem) => boolean;
    /** A month keeps the local time. A week uses the destination half hour. */
    readonly onMove?: (item: CalendarItem, start: string) => void;
    /** Permit dragging entries to or from past days (for release planning). */
    readonly allowPastMove?: boolean;
    /** An external card is currently being dragged onto the calendar. */
    readonly externalDragging?: boolean;
    /** Label shown on a day while an external card hovers over it. */
    readonly externalDropLabel?: string;
    /** Called when an external card is dropped onto a day or week slot. */
    readonly onExternalDrop?: (day: string, event: DragEvent<HTMLElement>, slot?: number) => void;
    /** Called when dragging of a calendar entry starts or ends. */
    readonly onDragItemChange?: (item: CalendarItem | null) => void;
    /**
     * Create an entry on a day that is not past. The week view also gives the
     * half-hour slot (0 to 47) of a click on an empty part of a row.
     */
    readonly onCreate?: (day: string, slot?: number) => void;
    /** Timeline: more entries exist before the first one. */
    readonly hasEarlier?: boolean;
    /** Timeline: more entries exist after the last one. */
    readonly hasLater?: boolean;
    /** Timeline: called when the reader comes near the start. */
    readonly onLoadEarlier?: () => void;
    /** Timeline: called when the reader comes near the end. */
    readonly onLoadLater?: () => void;
    readonly locale?: string;
    /** The display and drag zone. Omit it for the browser zone. */
    readonly timeZone?: string;
    /** The present time of the week view. The default is the browser clock. */
    readonly now?: Date;
    readonly labels?: CalendarBoardLabels;
    /**
     * Draws the entries of the host in all views. Return `undefined` for an
     * entry to show the standard entry.
     */
    readonly renderItem?: CalendarItemRenderer;
    readonly className?: string;
}
/**
 * A calendar of entries that go to one or more networks. It has a month
 * view, a week view and a continuous timeline. The host owns the data.
 */
export declare function CalendarBoard({ allowPastMove, anchor, canMove, className, continuousMonth, externalDragging, externalDropLabel, hasEarlier, hasLater, items, labels, locale, mode, now, onDragItemChange, onExternalDrop, onLoadEarlier, onCreate, onLoadLater, onMonthRangeChange, onMove, onSelect, renderItem, today, timeZone, }: CalendarBoardProps): import("react").JSX.Element;
//# sourceMappingURL=CalendarBoard.d.ts.map