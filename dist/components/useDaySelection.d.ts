import { type KeyboardEvent, type PointerEvent } from "react";
/** The first and the last day of a range, as indexes, first <= last. */
export interface DayRange {
    readonly first: number;
    readonly last: number;
}
interface DaySelectionOptions {
    readonly count: number;
    readonly active: number | null;
    readonly setActive: (day: number) => void;
    /** The day under the pointer; with `clamp`, the nearest day. */
    readonly dayAt: (event: PointerEvent<SVGSVGElement>, clamp: boolean) => number | null;
    readonly onSelect: ((range: DayRange) => void) | undefined;
}
/**
 * The selection of a day or a range of days on a chart: a pointer drag or
 * click, a touch drag or a second tap, Enter or Space, and Shift with the
 * arrow keys. Escape cancels.
 */
export declare function useDaySelection({ active, count, dayAt, onSelect, setActive, }: DaySelectionOptions): {
    /** The days that the band covers, while a selection is in progress. */
    range: DayRange | null;
    cancel: () => void;
    keyDown: (event: KeyboardEvent<SVGSVGElement>) => boolean;
    pointerDown: (event: PointerEvent<SVGSVGElement>) => void;
    pointerMove: (event: PointerEvent<SVGSVGElement>) => void;
    pointerUp: (event: PointerEvent<SVGSVGElement>) => void;
};
export {};
//# sourceMappingURL=useDaySelection.d.ts.map