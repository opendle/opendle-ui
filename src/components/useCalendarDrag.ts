import { useState, type DragEvent } from "react";

import { calendarDayKey } from "./calendarDates.js";
import { calendarDropTime } from "./calendarDropTime.js";
import type { CalendarItem } from "./calendarItems.js";

export interface CalendarEntryDrag {
  readonly onStart: (event: DragEvent<HTMLElement>) => void;
  readonly onEnd: () => void;
}

interface CalendarDragOptions {
  readonly items: readonly CalendarItem[];
  readonly canMove: ((item: CalendarItem) => boolean) | undefined;
  readonly onMove: ((item: CalendarItem, start: string) => void) | undefined;
  readonly allowPast?: boolean | undefined;
  readonly externalDragging?: boolean | undefined;
  readonly externalDropLabel?: string | undefined;
  readonly onExternalDrop?:
    | ((day: string, event: DragEvent<HTMLElement>, slot?: number) => void)
    | undefined;
  readonly onDragItemChange?: ((item: CalendarItem | null) => void) | undefined;
  readonly now: Date | undefined;
  readonly timeZone?: string | undefined;
}

function attachCardDragImage(event: DragEvent<HTMLElement>) {
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  const ghost = el.cloneNode(true) as HTMLElement;
  ghost.style.position = "fixed";
  ghost.style.top = "-9999px";
  ghost.style.left = "-9999px";
  ghost.style.width = `${String(Math.round(rect.width))}px`;
  ghost.style.height = `${String(Math.round(rect.height))}px`;
  ghost.style.margin = "0";
  ghost.style.pointerEvents = "none";
  ghost.style.boxShadow = "0 12px 28px rgba(0, 0, 0, 0.22)";
  ghost.style.opacity = "0.98";
  el.ownerDocument.body.appendChild(ghost);
  const offsetX = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
  const offsetY = Math.max(0, Math.min(rect.height, event.clientY - rect.top));
  event.dataTransfer.setDragImage(ghost, offsetX, offsetY);
  window.requestAnimationFrame(() => {
    ghost.remove();
  });
}

/** Native drag state is local to one board. The host owns persistence. */
export function useCalendarDrag({
  allowPast = false,
  canMove,
  externalDragging = false,
  externalDropLabel,
  items,
  now,
  onDragItemChange,
  onExternalDrop,
  onMove,
  timeZone,
}: CalendarDragOptions) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const present = () => now ?? new Date();
  const movable = (item: CalendarItem) =>
    onMove !== undefined &&
    canMove?.(item) === true &&
    (allowPast || Date.parse(item.start) > present().getTime());
  const dragged = items.find((item) => item.id === draggedId);
  const end = () => {
    setDraggedId(null);
    setActive(null);
    onDragItemChange?.(null);
  };
  return {
    sourceDay: dragged && calendarDayKey(new Date(dragged.start), timeZone),
    dragging: dragged !== undefined || externalDragging,
    entry(item: CalendarItem): CalendarEntryDrag | undefined {
      if (!movable(item)) return undefined;
      return {
        onStart(event) {
          if (!movable(item)) {
            event.preventDefault();
            return;
          }
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("application/x-opendle-calendar", item.id);
          event.dataTransfer.setData("text/plain", item.title);
          attachCardDragImage(event);
          setDraggedId(item.id);
          onDragItemChange?.(item);
        },
        onEnd: end,
      };
    },
    target(day: string, time: Intl.DateTimeFormat, slot?: number) {
      const key = `${day}:${String(slot ?? "day")}`;
      const start =
        dragged === undefined
          ? null
          : calendarDropTime(
              dragged.start,
              day,
              slot,
              present(),
              timeZone,
              allowPast,
            );
      const internalValid =
        start !== null && dragged !== undefined && movable(dragged);
      const externalValid =
        dragged === undefined &&
        externalDragging &&
        onExternalDrop !== undefined;
      const valid = internalValid || externalValid;
      const dropLabel = internalValid
        ? dragged.allDay === true
          ? day
          : time.format(new Date(start))
        : externalValid
          ? (externalDropLabel ?? day)
          : undefined;
      return {
        "data-drop-target":
          dragged === undefined && !externalDragging ? undefined : valid,
        "data-drop-active": valid && active === key ? true : undefined,
        "data-drop-label": dropLabel,
        onDragOver(event: DragEvent<HTMLElement>) {
          if (!valid) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
          setActive(key);
        },
        onDragLeave(event: DragEvent<HTMLElement>) {
          if (
            event.relatedTarget instanceof Node &&
            event.currentTarget.contains(event.relatedTarget)
          )
            return;
          setActive((current) => (current === key ? null : current));
        },
        onDrop(event: DragEvent<HTMLElement>) {
          event.preventDefault();
          const dropped = dragged;
          if (dropped === undefined) {
            setActive(null);
            if (externalValid) onExternalDrop(day, event, slot);
            return;
          }
          const value = calendarDropTime(
            dropped.start,
            day,
            slot,
            present(),
            timeZone,
            allowPast,
          );
          end();
          if (value === null || !movable(dropped)) return;
          if (
            event.dataTransfer.getData("application/x-opendle-calendar") !==
            dropped.id
          )
            return;
          if (Date.parse(value) !== Date.parse(dropped.start))
            onMove?.(dropped, value);
        },
      };
    },
  };
}

export type CalendarDrag = ReturnType<typeof useCalendarDrag>;
