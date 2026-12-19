import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from "react";

import {
  calendarDayDate,
  calendarDayKey,
  calendarGridDays,
  shiftCalendarAnchor,
  type CalendarMode,
} from "./calendarDates.js";
import {
  CalendarBoardEntry,
  type CalendarItemRenderer,
} from "./CalendarBoardEntry.js";
import { CalendarWeek } from "./CalendarWeek.js";
import { Icon } from "./Icon.js";
import {
  calendarBoardLabels,
  type CalendarBoardLabels,
  type CalendarItem,
} from "./calendarItems.js";
import { classes } from "./classes.js";
import { useCalendarDrag, type CalendarDrag } from "./useCalendarDrag.js";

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
  readonly onExternalDrop?: (
    day: string,
    event: DragEvent<HTMLElement>,
    slot?: number,
  ) => void;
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

interface DayGroup {
  readonly day: string;
  readonly items: readonly CalendarItem[];
  /** The first shown day of its month. */
  readonly startsMonth: boolean;
}

function groupByDay(
  items: readonly CalendarItem[],
  timeZone?: string,
): Map<string, CalendarItem[]> {
  const groups = new Map<string, CalendarItem[]>();
  const sorted = items.toSorted(
    (first, second) => Date.parse(first.start) - Date.parse(second.start),
  );
  for (const item of sorted) {
    const day = calendarDayKey(new Date(item.start), timeZone);
    const group = groups.get(day);
    if (group === undefined) groups.set(day, [item]);
    else group.push(item);
  }
  return groups;
}

interface Formats {
  readonly time: Intl.DateTimeFormat;
  readonly hour: Intl.DateTimeFormat;
  readonly weekday: Intl.DateTimeFormat;
  readonly fullDay: Intl.DateTimeFormat;
  readonly shortMonth: Intl.DateTimeFormat;
  readonly month: Intl.DateTimeFormat;
}

// Keep a buffer on each side so the user can scroll across a month boundary.
const minBufferWeeks = 12;
const recenterWeeks = 4;
const edgeMarginWeeks = 3;

function smallestWeekSpan(children: HTMLCollection): number {
  let smallest = Number.POSITIVE_INFINITY;
  for (let i = 0; i + 7 < children.length; i += 7) {
    const height =
      (children[i + 7] as HTMLElement).offsetTop -
      (children[i] as HTMLElement).offsetTop;
    if (height > 0 && height < smallest) smallest = height;
  }
  return Number.isFinite(smallest) ? smallest : 0;
}

function minWeekHeight(list: HTMLOListElement): number {
  const first = list.children[0];
  if (!(first instanceof HTMLElement)) return 0;
  const cssMin = Number.parseFloat(getComputedStyle(first).minHeight);
  if (Number.isFinite(cssMin) && cssMin > 0) {
    const second = list.children[1];
    const stacked =
      second instanceof HTMLElement && second.offsetTop > first.offsetTop;
    return stacked ? cssMin * 7 : cssMin;
  }
  return smallestWeekSpan(list.children);
}

function neededBufferWeeks(list: HTMLOListElement): number {
  const weekHeight = minWeekHeight(list);
  if (list.clientHeight <= 0 || weekHeight <= 0) return minBufferWeeks;
  const halfViewWeeks = Math.ceil(list.clientHeight / 2 / weekHeight);
  return Math.max(
    minBufferWeeks,
    halfViewWeeks + recenterWeeks + edgeMarginWeeks,
  );
}

function monthDays(
  center: string,
  source: string | undefined,
  bufferWeeks: number,
): readonly string[] {
  // Keep the source in the DOM during long drags. Drop the extra weeks on release.
  const before = shiftCalendarAnchor("week", center, -bufferWeeks);
  const after = shiftCalendarAnchor("week", center, bufferWeeks);
  const first = source && source < before ? source : before;
  const last = source && source > after ? source : after;
  const day = calendarDayDate(calendarGridDays("week", first)[0] ?? first);
  const end = calendarDayDate(calendarGridDays("week", last)[6] ?? last);
  const days: string[] = [];
  while (day <= end) {
    days.push(calendarDayKey(day));
    day.setDate(day.getDate() + 1);
  }
  return days;
}

// Rows can grow as posts load. Track a date and its position, not a row height.
function visibleDay(list: HTMLOListElement, days: readonly string[]) {
  const y = list.scrollTop + list.clientHeight / 2;
  let low = 0;
  let high = list.children.length;
  while (low < high) {
    const mid = Math.floor((high + low) / 2);
    const cell = list.children[mid] as HTMLElement;
    if (cell.offsetTop + cell.offsetHeight <= y) low = mid + 1;
    else high = mid;
  }
  const cell = list.children[low] as HTMLElement | undefined;
  const day = days[low];
  return cell && day
    ? {
        day,
        offset: cell.offsetTop - list.scrollTop,
        week: Math.floor(low / 7),
      }
    : null;
}

function useMonthScroll({
  anchor,
  continuous,
  drag,
  groups,
  mode,
  onMonthRangeChange,
  renderItem,
}: GridProps) {
  const [scrolledDay, setCenter] = useState<string | null>(null);
  const [bufferWeeks, setBufferWeeks] = useState(minBufferWeeks);
  const center = scrolledDay ?? anchor;
  const days = useMemo(
    () =>
      continuous
        ? monthDays(center, drag.sourceDay, bufferWeeks)
        : calendarGridDays(mode, anchor),
    [anchor, bufferWeeks, center, continuous, mode, drag.sourceDay],
  );
  const listRef = useRef<HTMLOListElement>(null);
  const position = useRef<ReturnType<typeof visibleDay>>(null);
  const restoredTop = useRef(-1);
  const first = days[0] ?? anchor;
  const last = days.at(-1) ?? anchor;
  const attach = useCallback(
    (list: HTMLOListElement | null) => {
      listRef.current = list;
      if (list) onMonthRangeChange?.(first, last);
    },
    [first, last, onMonthRangeChange],
  );

  useEffect(() => {
    const list = listRef.current;
    if (!continuous || !list || typeof ResizeObserver === "undefined") return;
    const sync = () => {
      const next = neededBufferWeeks(list);
      setBufferWeeks((current) => (current === next ? current : next));
    };
    const observer = new ResizeObserver(sync);
    observer.observe(list);
    return () => {
      observer.disconnect();
    };
  }, [continuous]);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const saved = position.current;
    const cell = list.children[days.indexOf(saved?.day ?? anchor)] as
      HTMLElement | undefined;
    if (!cell) return;
    if (saved) {
      list.scrollTop =
        cell.offsetTop -
        (saved.offset <= -cell.offsetHeight ? 0 : saved.offset);
    } else {
      // Open on a whole row. Leave some previous days in view when they fit.
      const top =
        cell.offsetTop -
        Math.max(0, (list.clientHeight - cell.offsetHeight) / 3);
      let start = cell;
      while (
        start.previousElementSibling instanceof HTMLElement &&
        start.previousElementSibling.offsetTop >= top
      ) {
        start = start.previousElementSibling;
      }
      list.scrollTop = start.offsetTop;
    }
    restoredTop.current = list.scrollTop;
  }, [anchor, days, groups, renderItem]);

  function onScroll() {
    const list = listRef.current;
    // A layout update must not replace the date the user chose.
    if (!list || list.scrollTop === restoredTop.current) return;
    restoredTop.current = -1;
    const current = visibleDay(list, days);
    position.current = current;
    if (
      current &&
      Math.abs(current.week - Math.floor(days.indexOf(center) / 7)) >=
        recenterWeeks
    ) {
      setCenter(current.day);
    }
  }

  useEffect(() => {
    const list = listRef.current;
    if (!list || !drag.dragging) return;
    let frame = 0;
    let speed = 0;
    const scroll = () => {
      list.scrollTop += speed;
      frame = requestAnimationFrame(scroll);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const over = (event: globalThis.DragEvent) => {
      const { top, bottom } = list.getBoundingClientRect();
      const distance = Math.min(event.clientY - top, bottom - event.clientY);
      if (distance >= 48) {
        stop();
        return;
      }
      speed = (event.clientY < top + 48 ? -1 : 1) * (1 + (48 - distance) / 6);
      if (!frame) frame = requestAnimationFrame(scroll);
    };
    const leave = (event: globalThis.DragEvent) => {
      if (!(
        event.relatedTarget instanceof Node &&
        list.contains(event.relatedTarget)
      ))
        stop();
    };
    list.addEventListener("dragover", over);
    list.addEventListener("dragleave", leave);
    return () => {
      stop();
      list.removeEventListener("dragover", over);
      list.removeEventListener("dragleave", leave);
    };
  }, [drag.dragging]);
  return { days, scroll: { ref: attach, onScroll, tabIndex: 0 } };
}

interface GridProps {
  readonly continuous: boolean;
  readonly onMonthRangeChange: CalendarBoardProps["onMonthRangeChange"];
  readonly drag: CalendarDrag;
  readonly mode: "month" | "week";
  readonly anchor: string;
  readonly today: string;
  readonly groups: Map<string, CalendarItem[]>;
  readonly formats: Formats;
  readonly labels: CalendarBoardLabels;
  readonly onSelect: (item: CalendarItem) => void;
  readonly onCreate: ((day: string, slot?: number) => void) | undefined;
  readonly renderItem: CalendarItemRenderer | undefined;
}

/** The day exists and is in another `YYYY-MM` month. */
function otherMonth(day: string | undefined, month: string): boolean {
  return day !== undefined && day.slice(0, 7) !== month;
}

function Grid(props: GridProps) {
  const {
    anchor,
    continuous,
    drag,
    formats,
    groups,
    labels,
    mode,
    onCreate,
    onSelect,
    renderItem,
    today,
  } = props;
  const { days, scroll } = useMonthScroll(props);
  const anchorMonth = anchor.slice(0, 7);
  const hasItems = days.some((day) => groups.has(day));
  return (
    <>
      <div aria-hidden="true" className="od-calendar-weekdays">
        {days.slice(0, 7).map((day) => (
          <span key={day}>{formats.weekday.format(calendarDayDate(day))}</span>
        ))}
      </div>
      <ol className="od-calendar-grid" {...(continuous ? scroll : {})}>
        {days.map((day, index) => {
          const date = calendarDayDate(day);
          const items = groups.get(day) ?? [];
          const month = day.slice(0, 7);
          return (
            <li
              className="od-calendar-day"
              data-empty={items.length === 0}
              data-month-end={otherMonth(days[index + 1], month) || undefined}
              data-month-end-below={
                otherMonth(days[index + 7], month) || undefined
              }
              data-month-start={
                (continuous && date.getDate() === 1) || undefined
              }
              data-outside={
                !continuous &&
                mode === "month" &&
                day.slice(0, 7) !== anchorMonth
              }
              data-past={day < today}
              data-today={day === today}
              key={day}
              {...drag.target(day, formats.time)}
            >
              <time
                aria-current={day === today ? "date" : undefined}
                aria-label={formats.fullDay.format(date)}
                className="od-calendar-day-head"
                dateTime={day}
              >
                <span className="od-calendar-day-weekday">
                  {formats.weekday.format(date)}
                </span>
                <span className="od-calendar-day-number">{date.getDate()}</span>
                {continuous ? (
                  <span className="od-calendar-month-label">
                    {formats.shortMonth.format(date)}
                  </span>
                ) : null}
              </time>
              {onCreate === undefined || day < today ? null : (
                <button
                  aria-label={`${labels.create ?? "New post"}: ${formats.fullDay.format(date)}`}
                  className="od-calendar-create"
                  onClick={() => {
                    onCreate(day);
                  }}
                  title={labels.create ?? "New post"}
                  type="button"
                >
                  <Icon name="plus" size={14} />
                </button>
              )}
              {items.map((item) => (
                <CalendarBoardEntry
                  drag={drag.entry(item)}
                  item={item}
                  key={item.id}
                  labels={labels}
                  onSelect={onSelect}
                  renderItem={renderItem}
                  time={formats.time.format(new Date(item.start))}
                />
              ))}
            </li>
          );
        })}
      </ol>
      {continuous || hasItems ? null : (
        <p className="od-calendar-empty">{labels.empty}</p>
      )}
    </>
  );
}

interface TimelineProps {
  readonly today: string;
  readonly groups: Map<string, CalendarItem[]>;
  readonly formats: Formats;
  readonly labels: CalendarBoardLabels;
  readonly onSelect: (item: CalendarItem) => void;
  readonly hasEarlier: boolean;
  readonly hasLater: boolean;
  readonly onLoadEarlier: (() => void) | undefined;
  readonly onLoadLater: (() => void) | undefined;
  readonly renderItem: CalendarItemRenderer | undefined;
}

function Timeline({
  formats,
  groups,
  hasEarlier,
  hasLater,
  labels,
  onLoadEarlier,
  onLoadLater,
  onSelect,
  renderItem,
  today,
}: TimelineProps) {
  const days = useMemo<readonly DayGroup[]>(() => {
    const keys = new Set(groups.keys());
    keys.add(today);
    return [...keys].toSorted().map((day, index, sorted) => ({
      day,
      items: groups.get(day) ?? [],
      startsMonth: sorted[index - 1]?.slice(0, 7) !== day.slice(0, 7),
    }));
  }, [groups, today]);

  const rootRef = useRef<HTMLDivElement>(null);
  const opened = useRef(false);
  const previous = useRef<{ first: string; height: number } | null>(null);
  const firstDay = days[0]?.day ?? today;

  // Open at the present. Then keep the reader in place when earlier days
  // appear above.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (root === null) return;
    const scroller = root.ownerDocument.documentElement;
    if (!opened.current) {
      opened.current = true;
      root
        .querySelector<HTMLElement>('[data-today="true"]')
        ?.scrollIntoView({ block: "start" });
    } else if (previous.current !== null && previous.current.first > firstDay) {
      root.ownerDocument.defaultView?.scrollBy(
        0,
        scroller.scrollHeight - previous.current.height,
      );
    }
    previous.current = { first: firstDay, height: scroller.scrollHeight };
  }, [days, firstDay]);

  const observe = useCallback(
    (load: (() => void) | undefined) => (button: HTMLButtonElement | null) => {
      if (button === null || load === undefined) return undefined;
      if (typeof IntersectionObserver === "undefined") return undefined;
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) load();
        },
        { rootMargin: "400px 0px" },
      );
      observer.observe(button);
      return () => {
        observer.disconnect();
      };
    },
    [],
  );
  const earlierRef = useMemo(
    () => observe(onLoadEarlier),
    [observe, onLoadEarlier],
  );
  const laterRef = useMemo(() => observe(onLoadLater), [observe, onLoadLater]);

  return (
    <div className="od-calendar-timeline" ref={rootRef}>
      {hasEarlier ? (
        <button
          className="od-calendar-more"
          onClick={onLoadEarlier}
          ref={earlierRef}
          type="button"
        >
          {labels.earlier}
        </button>
      ) : null}
      <ol className="od-calendar-timeline-days">
        {days.map(({ day, items, startsMonth }) => {
          const date = calendarDayDate(day);
          return (
            <li
              className="od-calendar-timeline-day"
              data-empty={items.length === 0}
              data-past={day < today}
              data-today={day === today}
              key={day}
            >
              {startsMonth ? (
                <h2 className="od-calendar-timeline-month">
                  {formats.month.format(date)}
                </h2>
              ) : null}
              <time
                aria-current={day === today ? "date" : undefined}
                aria-label={formats.fullDay.format(date)}
                className="od-calendar-day-head"
                dateTime={day}
              >
                <span className="od-calendar-day-weekday">
                  {formats.weekday.format(date)}
                </span>
                <span className="od-calendar-day-number">{date.getDate()}</span>
              </time>
              <div className="od-calendar-timeline-items">
                {items.length === 0 ? (
                  <span className="od-calendar-timeline-now">
                    {labels.today}
                  </span>
                ) : (
                  items.map((item) => (
                    <CalendarBoardEntry
                      item={item}
                      key={item.id}
                      labels={labels}
                      layout="row"
                      onSelect={onSelect}
                      renderItem={renderItem}
                      time={formats.time.format(new Date(item.start))}
                    />
                  ))
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {hasLater ? (
        <button
          className="od-calendar-more"
          onClick={onLoadLater}
          ref={laterRef}
          type="button"
        >
          {labels.later}
        </button>
      ) : null}
    </div>
  );
}

/**
 * A calendar of entries that go to one or more networks. It has a month
 * view, a week view and a continuous timeline. The host owns the data.
 */
export function CalendarBoard({
  allowPastMove = false,
  anchor,
  canMove,
  className,
  continuousMonth = false,
  externalDragging = false,
  externalDropLabel,
  hasEarlier = false,
  hasLater = false,
  items,
  labels = calendarBoardLabels,
  locale,
  mode,
  now,
  onDragItemChange,
  onExternalDrop,
  onLoadEarlier,
  onCreate,
  onLoadLater,
  onMonthRangeChange,
  onMove,
  onSelect,
  renderItem,
  today,
  timeZone,
}: CalendarBoardProps) {
  const formats = useMemo<Formats>(
    () => ({
      time: new Intl.DateTimeFormat(locale, {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }),
      hour: new Intl.DateTimeFormat(locale, {
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }),
      weekday: new Intl.DateTimeFormat(locale, { weekday: "short" }),
      fullDay: new Intl.DateTimeFormat(locale, {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
      shortMonth: new Intl.DateTimeFormat(locale, {
        month: "short",
        year: "numeric",
      }),
      month: new Intl.DateTimeFormat(locale, {
        month: "long",
        year: "numeric",
      }),
    }),
    [locale, timeZone],
  );
  const groups = useMemo(() => groupByDay(items, timeZone), [items, timeZone]);
  const drag = useCalendarDrag({
    allowPast: allowPastMove,
    canMove,
    externalDragging,
    externalDropLabel,
    items,
    now,
    onDragItemChange,
    onExternalDrop,
    onMove,
    timeZone,
  });
  return (
    <section
      aria-label={labels.board}
      className={classes("od-calendar", className)}
      data-mode={mode}
      data-continuous={(mode === "month" && continuousMonth) || undefined}
      data-dragging={drag.dragging || undefined}
    >
      {mode === "timeline" ? (
        <Timeline
          formats={formats}
          groups={groups}
          hasEarlier={hasEarlier}
          hasLater={hasLater}
          labels={labels}
          onLoadEarlier={onLoadEarlier}
          onLoadLater={onLoadLater}
          onSelect={onSelect}
          renderItem={renderItem}
          today={today}
        />
      ) : (
        <>
          {mode === "week" ? (
            <CalendarWeek
              anchor={anchor}
              drag={drag}
              formats={formats}
              groups={groups}
              labels={labels}
              now={now}
              onCreate={onCreate}
              onSelect={onSelect}
              renderItem={renderItem}
              today={today}
              timeZone={timeZone}
            />
          ) : null}
          <Grid
            anchor={anchor}
            continuous={mode === "month" && continuousMonth}
            key={mode === "month" && continuousMonth ? anchor : mode}
            onMonthRangeChange={onMonthRangeChange}
            drag={drag}
            formats={formats}
            groups={groups}
            labels={labels}
            mode={mode}
            onCreate={onCreate}
            onSelect={onSelect}
            renderItem={renderItem}
            today={today}
          />
        </>
      )}
    </section>
  );
}
