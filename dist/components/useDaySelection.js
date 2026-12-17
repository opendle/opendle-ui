import { useRef, useState } from "react";
import { chartKeyIndex } from "./chartScale.js";
/** A touch moves this many pixels across before it selects a range. */
const dragDistance = 8;
function rangeOf(anchor, end) {
    return { first: Math.min(anchor, end), last: Math.max(anchor, end) };
}
/**
 * The selection of a day or a range of days on a chart: a pointer drag or
 * click, a touch drag or a second tap, Enter or Space, and Shift with the
 * arrow keys. Escape cancels.
 */
export function useDaySelection({ active, count, dayAt, onSelect, setActive, }) {
    const [selection, setSelection] = useState(null);
    const press = useRef(null);
    const cancel = () => {
        press.current = null;
        setSelection(null);
    };
    const finish = (anchor, end) => {
        cancel();
        onSelect?.(rangeOf(anchor, end));
    };
    const pointerDown = (event) => {
        if (onSelect === undefined || event.button !== 0)
            return;
        const day = dayAt(event, false);
        if (day === null)
            return;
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
    const pointerMove = (event) => {
        const current = press.current;
        if (current?.id !== event.pointerId)
            return;
        if (!current.dragging) {
            if (Math.abs(event.clientX - current.x) < dragDistance)
                return;
            press.current = { ...current, dragging: true };
            event.currentTarget.setPointerCapture(event.pointerId);
        }
        const day = dayAt(event, true);
        if (day === null)
            return;
        setSelection({ anchor: current.day, end: day });
        setActive(day);
    };
    const pointerUp = (event) => {
        const current = press.current;
        if (current?.id !== event.pointerId)
            return;
        if (current.dragging)
            finish(current.day, dayAt(event, true) ?? current.day);
        else if (current.shown)
            finish(current.day, current.day);
        else
            cancel();
    };
    /** Handles a key of the selection, and tells if it did. */
    const keyDown = (event) => {
        if (onSelect === undefined)
            return false;
        if (event.key === "Escape") {
            if (selection === null && press.current === null)
                return false;
            cancel();
            return true;
        }
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (selection !== null)
                finish(selection.anchor, selection.end);
            else if (active !== null)
                finish(active, active);
            return true;
        }
        const next = chartKeyIndex(event.key, active, count);
        if (next === undefined)
            return false;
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
//# sourceMappingURL=useDaySelection.js.map