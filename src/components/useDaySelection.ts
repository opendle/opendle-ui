import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { chartKeyIndex } from "./chartScale.js";

/** A touch moves this many pixels across before it selects a range. */
const dragDistance = 8;

/** The first and the last day of a range, as indexes, first <= last. */
export interface DayRange {
  readonly first: number;
  readonly last: number;
}

interface Press {
  readonly id: number;
  readonly x: number;
  readonly day: number;
  /** The day showed its values before this press. */
  readonly shown: boolean;
  readonly dragging: boolean;
}

interface DaySelectionOptions {
  readonly count: number;
  readonly active: number | null;
  readonly setActive: (day: number) => void;
  /** The day under the pointer; with `clamp`, the nearest day. */
  readonly dayAt: (
    event: PointerEvent<SVGSVGElement>,
    clamp: boolean,
  ) => number | null;
  readonly onSelect: ((range: DayRange) => void) | undefined;
}

function rangeOf(anchor: number, end: number): DayRange {
  return { first: Math.min(anchor, end), last: Math.max(anchor, end) };
}

/**
 * The selection of a day or a range of days on a chart: a pointer drag or
 * click, a touch drag or a second tap, Enter or Space, and Shift with the
 * arrow keys. Escape cancels.
 */
export function useDaySelection({
  active,
  count,
  dayAt,
  onSelect,
  setActive,
}: DaySelectionOptions) {
  const [selection, setSelection] = useState<{
    readonly anchor: number;
    readonly end: number;
  } | null>(null);
  const press = useRef<Press | null>(null);

  const cancel = () => {
    press.current = null;
    setSelection(null);
  };
  const finish = (anchor: number, end: number) => {
    cancel();
    onSelect?.(rangeOf(anchor, end));
  };

  const pointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (onSelect === undefined || event.button !== 0) return;
    const day = dayAt(event, false);
    if (day === null) return;
    const touch = event.pointerType === "touch";
    press.current = {
      id: event.pointerId,
      x: event.clientX,
      day,
      shown: active === day,
      dragging: !touch,
    };
    if (!touch) {
      event.currentTarget.setPointerCapture(event.pointerId);
      setSelection({ anchor: day, end: day });
    }
    setActive(day);
  };
  const pointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const current = press.current;
    if (current?.id !== event.pointerId) return;
    if (!current.dragging) {
      if (Math.abs(event.clientX - current.x) < dragDistance) return;
      press.current = { ...current, dragging: true };
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const day = dayAt(event, true);
    if (day === null) return;
    setSelection({ anchor: current.day, end: day });
    setActive(day);
  };
  const pointerUp = (event: PointerEvent<SVGSVGElement>) => {
    const current = press.current;
    if (current?.id !== event.pointerId) return;
    if (current.dragging)
      finish(current.day, dayAt(event, true) ?? current.day);
    else if (current.shown) finish(current.day, current.day);
    else cancel();
  };

  /** Handles a key of the selection, and tells if it did. */
  const keyDown = (event: KeyboardEvent<SVGSVGElement>): boolean => {
    if (onSelect === undefined) return false;
    if (event.key === "Escape") {
      if (selection === null && press.current === null) return false;
      cancel();
      return true;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (selection !== null) finish(selection.anchor, selection.end);
      else if (active !== null) finish(active, active);
      return true;
    }
    const next = chartKeyIndex(event.key, active, count);
    if (next === undefined) return false;
    if (!event.shiftKey || !event.key.startsWith("Arrow")) {
      setSelection(null);
      return false;
    }
    event.preventDefault();
    setSelection({ anchor: selection?.anchor ?? active ?? next, end: next });
    setActive(next);
    return true;
  };

  return {
    /** The days that the band covers, while a selection is in progress. */
    range: selection === null ? null : rangeOf(selection.anchor, selection.end),
    cancel,
    keyDown,
    pointerDown,
    pointerMove,
    pointerUp,
  };
}
