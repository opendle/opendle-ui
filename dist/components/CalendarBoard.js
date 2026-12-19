import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, } from "react";
import { calendarDayDate, calendarDayKey, calendarGridDays, shiftCalendarAnchor, } from "./calendarDates.js";
import { CalendarBoardEntry, } from "./CalendarBoardEntry.js";
import { CalendarWeek } from "./CalendarWeek.js";
import { Icon } from "./Icon.js";
import { calendarBoardLabels, } from "./calendarItems.js";
import { classes } from "./classes.js";
import { useCalendarDrag } from "./useCalendarDrag.js";
function groupByDay(items, timeZone) {
    const groups = new Map();
    const sorted = items.toSorted((first, second) => Date.parse(first.start) - Date.parse(second.start));
    for (const item of sorted) {
        const day = calendarDayKey(new Date(item.start), timeZone);
        const group = groups.get(day);
        if (group === undefined)
            groups.set(day, [item]);
        else
            group.push(item);
    }
    return groups;
}
// Keep a buffer on each side so the user can scroll across a month boundary.
const minBufferWeeks = 12;
const recenterWeeks = 4;
const edgeMarginWeeks = 3;
function smallestWeekSpan(children) {
    let smallest = Number.POSITIVE_INFINITY;
    for (let i = 0; i + 7 < children.length; i += 7) {
        const height = children[i + 7].offsetTop -
            children[i].offsetTop;
        if (height > 0 && height < smallest)
            smallest = height;
    }
    return Number.isFinite(smallest) ? smallest : 0;
}
function minWeekHeight(list) {
    const first = list.children[0];
    if (!(first instanceof HTMLElement))
        return 0;
    const cssMin = Number.parseFloat(getComputedStyle(first).minHeight);
    if (Number.isFinite(cssMin) && cssMin > 0) {
        const second = list.children[1];
        const stacked = second instanceof HTMLElement && second.offsetTop > first.offsetTop;
        return stacked ? cssMin * 7 : cssMin;
    }
    return smallestWeekSpan(list.children);
}
function neededBufferWeeks(list) {
    const weekHeight = minWeekHeight(list);
    if (list.clientHeight <= 0 || weekHeight <= 0)
        return minBufferWeeks;
    const halfViewWeeks = Math.ceil(list.clientHeight / 2 / weekHeight);
    return Math.max(minBufferWeeks, halfViewWeeks + recenterWeeks + edgeMarginWeeks);
}
function monthDays(center, source, bufferWeeks) {
    // Keep the source in the DOM during long drags. Drop the extra weeks on release.
    const before = shiftCalendarAnchor("week", center, -bufferWeeks);
    const after = shiftCalendarAnchor("week", center, bufferWeeks);
    const first = source && source < before ? source : before;
    const last = source && source > after ? source : after;
    const day = calendarDayDate(calendarGridDays("week", first)[0] ?? first);
    const end = calendarDayDate(calendarGridDays("week", last)[6] ?? last);
    const days = [];
    while (day <= end) {
        days.push(calendarDayKey(day));
        day.setDate(day.getDate() + 1);
    }
    return days;
}
// Rows can grow as posts load. Track a date and its position, not a row height.
function visibleDay(list, days) {
    const y = list.scrollTop + list.clientHeight / 2;
    let low = 0;
    let high = list.children.length;
    while (low < high) {
        const mid = Math.floor((high + low) / 2);
        const cell = list.children[mid];
        if (cell.offsetTop + cell.offsetHeight <= y)
            low = mid + 1;
        else
            high = mid;
    }
    const cell = list.children[low];
    const day = days[low];
    return cell && day
        ? {
            day,
            offset: cell.offsetTop - list.scrollTop,
            week: Math.floor(low / 7),
        }
        : null;
}
function useMonthScroll({ anchor, continuous, drag, groups, mode, onMonthRangeChange, renderItem, }) {
    const [scrolledDay, setCenter] = useState(null);
    const [bufferWeeks, setBufferWeeks] = useState(minBufferWeeks);
    const center = scrolledDay ?? anchor;
    const days = useMemo(() => continuous
        ? monthDays(center, drag.sourceDay, bufferWeeks)
        : calendarGridDays(mode, anchor), [anchor, bufferWeeks, center, continuous, mode, drag.sourceDay]);
    const listRef = useRef(null);
    const position = useRef(null);
    const restoredTop = useRef(-1);
    const first = days[0] ?? anchor;
    const last = days.at(-1) ?? anchor;
    const attach = useCallback((list) => {
        listRef.current = list;
        if (list)
            onMonthRangeChange?.(first, last);
    }, [first, last, onMonthRangeChange]);
    useEffect(() => {
        const list = listRef.current;
        if (!continuous || !list || typeof ResizeObserver === "undefined")
            return;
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
        if (!list)
            return;
        const saved = position.current;
        const cell = list.children[days.indexOf(saved?.day ?? anchor)];
        if (!cell)
            return;
        if (saved) {
            list.scrollTop =
                cell.offsetTop -
                    (saved.offset <= -cell.offsetHeight ? 0 : saved.offset);
        }
        else {
            // Open on a whole row. Leave some previous days in view when they fit.
            const top = cell.offsetTop -
                Math.max(0, (list.clientHeight - cell.offsetHeight) / 3);
            let start = cell;
            while (start.previousElementSibling instanceof HTMLElement &&
                start.previousElementSibling.offsetTop >= top) {
                start = start.previousElementSibling;
            }
            list.scrollTop = start.offsetTop;
        }
        restoredTop.current = list.scrollTop;
    }, [anchor, days, groups, renderItem]);
    function onScroll() {
        const list = listRef.current;
        // A layout update must not replace the date the user chose.
        if (!list || list.scrollTop === restoredTop.current)
            return;
        restoredTop.current = -1;
        const current = visibleDay(list, days);
        position.current = current;
        if (current &&
            Math.abs(current.week - Math.floor(days.indexOf(center) / 7)) >=
                recenterWeeks) {
            setCenter(current.day);
        }
    }
    useEffect(() => {
        const list = listRef.current;
        if (!list || !drag.dragging)
            return;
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
        const over = (event) => {
            const { top, bottom } = list.getBoundingClientRect();
            const distance = Math.min(event.clientY - top, bottom - event.clientY);
            if (distance >= 48) {
                stop();
                return;
            }
            speed = (event.clientY < top + 48 ? -1 : 1) * (1 + (48 - distance) / 6);
            if (!frame)
                frame = requestAnimationFrame(scroll);
        };
        const leave = (event) => {
            if (!(event.relatedTarget instanceof Node &&
                list.contains(event.relatedTarget)))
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
/** The day exists and is in another `YYYY-MM` month. */
function otherMonth(day, month) {
    return day !== undefined && day.slice(0, 7) !== month;
}
function Grid(props) {
    const { anchor, continuous, drag, formats, groups, labels, mode, onCreate, onSelect, renderItem, today, } = props;
    const { days, scroll } = useMonthScroll(props);
    const anchorMonth = anchor.slice(0, 7);
    const hasItems = days.some((day) => groups.has(day));
    return (_jsxs(_Fragment, { children: [_jsx("div", { "aria-hidden": "true", className: "od-calendar-weekdays", children: days.slice(0, 7).map((day) => (_jsx("span", { children: formats.weekday.format(calendarDayDate(day)) }, day))) }), _jsx("ol", { className: "od-calendar-grid", ...(continuous ? scroll : {}), children: days.map((day, index) => {
                    const date = calendarDayDate(day);
                    const items = groups.get(day) ?? [];
                    const month = day.slice(0, 7);
                    return (_jsxs("li", { className: "od-calendar-day", "data-empty": items.length === 0, "data-month-end": otherMonth(days[index + 1], month) || undefined, "data-month-end-below": otherMonth(days[index + 7], month) || undefined, "data-month-start": (continuous && date.getDate() === 1) || undefined, "data-outside": !continuous &&
                            mode === "month" &&
                            day.slice(0, 7) !== anchorMonth, "data-past": day < today, "data-today": day === today, ...drag.target(day, formats.time), children: [_jsxs("time", { "aria-current": day === today ? "date" : undefined, "aria-label": formats.fullDay.format(date), className: "od-calendar-day-head", dateTime: day, children: [_jsx("span", { className: "od-calendar-day-weekday", children: formats.weekday.format(date) }), _jsx("span", { className: "od-calendar-day-number", children: date.getDate() }), continuous ? (_jsx("span", { className: "od-calendar-month-label", children: formats.shortMonth.format(date) })) : null] }), onCreate === undefined || day < today ? null : (_jsx("button", { "aria-label": `${labels.create ?? "New post"}: ${formats.fullDay.format(date)}`, className: "od-calendar-create", onClick: () => {
                                    onCreate(day);
                                }, title: labels.create ?? "New post", type: "button", children: _jsx(Icon, { name: "plus", size: 14 }) })), items.map((item) => (_jsx(CalendarBoardEntry, { drag: drag.entry(item), item: item, labels: labels, onSelect: onSelect, renderItem: renderItem, time: formats.time.format(new Date(item.start)) }, item.id)))] }, day));
                }) }), continuous || hasItems ? null : (_jsx("p", { className: "od-calendar-empty", children: labels.empty }))] }));
}
function Timeline({ formats, groups, hasEarlier, hasLater, labels, onLoadEarlier, onLoadLater, onSelect, renderItem, today, }) {
    const days = useMemo(() => {
        const keys = new Set(groups.keys());
        keys.add(today);
        return [...keys].toSorted().map((day, index, sorted) => ({
            day,
            items: groups.get(day) ?? [],
            startsMonth: sorted[index - 1]?.slice(0, 7) !== day.slice(0, 7),
        }));
    }, [groups, today]);
    const rootRef = useRef(null);
    const opened = useRef(false);
    const previous = useRef(null);
    const firstDay = days[0]?.day ?? today;
    // Open at the present. Then keep the reader in place when earlier days
    // appear above.
    useLayoutEffect(() => {
        const root = rootRef.current;
        if (root === null)
            return;
        const scroller = root.ownerDocument.documentElement;
        if (!opened.current) {
            opened.current = true;
            root
                .querySelector('[data-today="true"]')
                ?.scrollIntoView({ block: "start" });
        }
        else if (previous.current !== null && previous.current.first > firstDay) {
            root.ownerDocument.defaultView?.scrollBy(0, scroller.scrollHeight - previous.current.height);
        }
        previous.current = { first: firstDay, height: scroller.scrollHeight };
    }, [days, firstDay]);
    const observe = useCallback((load) => (button) => {
        if (button === null || load === undefined)
            return undefined;
        if (typeof IntersectionObserver === "undefined")
            return undefined;
        const observer = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting))
                load();
        }, { rootMargin: "400px 0px" });
        observer.observe(button);
        return () => {
            observer.disconnect();
        };
    }, []);
    const earlierRef = useMemo(() => observe(onLoadEarlier), [observe, onLoadEarlier]);
    const laterRef = useMemo(() => observe(onLoadLater), [observe, onLoadLater]);
    return (_jsxs("div", { className: "od-calendar-timeline", ref: rootRef, children: [hasEarlier ? (_jsx("button", { className: "od-calendar-more", onClick: onLoadEarlier, ref: earlierRef, type: "button", children: labels.earlier })) : null, _jsx("ol", { className: "od-calendar-timeline-days", children: days.map(({ day, items, startsMonth }) => {
                    const date = calendarDayDate(day);
                    return (_jsxs("li", { className: "od-calendar-timeline-day", "data-empty": items.length === 0, "data-past": day < today, "data-today": day === today, children: [startsMonth ? (_jsx("h2", { className: "od-calendar-timeline-month", children: formats.month.format(date) })) : null, _jsxs("time", { "aria-current": day === today ? "date" : undefined, "aria-label": formats.fullDay.format(date), className: "od-calendar-day-head", dateTime: day, children: [_jsx("span", { className: "od-calendar-day-weekday", children: formats.weekday.format(date) }), _jsx("span", { className: "od-calendar-day-number", children: date.getDate() })] }), _jsx("div", { className: "od-calendar-timeline-items", children: items.length === 0 ? (_jsx("span", { className: "od-calendar-timeline-now", children: labels.today })) : (items.map((item) => (_jsx(CalendarBoardEntry, { item: item, labels: labels, layout: "row", onSelect: onSelect, renderItem: renderItem, time: formats.time.format(new Date(item.start)) }, item.id)))) })] }, day));
                }) }), hasLater ? (_jsx("button", { className: "od-calendar-more", onClick: onLoadLater, ref: laterRef, type: "button", children: labels.later })) : null] }));
}
/**
 * A calendar of entries that go to one or more networks. It has a month
 * view, a week view and a continuous timeline. The host owns the data.
 */
export function CalendarBoard({ allowPastMove = false, anchor, canMove, className, continuousMonth = false, externalDragging = false, externalDropLabel, hasEarlier = false, hasLater = false, items, labels = calendarBoardLabels, locale, mode, now, onDragItemChange, onExternalDrop, onLoadEarlier, onCreate, onLoadLater, onMonthRangeChange, onMove, onSelect, renderItem, today, timeZone, }) {
    const formats = useMemo(() => ({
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
    }), [locale, timeZone]);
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
    return (_jsx("section", { "aria-label": labels.board, className: classes("od-calendar", className), "data-mode": mode, "data-continuous": (mode === "month" && continuousMonth) || undefined, "data-dragging": drag.dragging || undefined, children: mode === "timeline" ? (_jsx(Timeline, { formats: formats, groups: groups, hasEarlier: hasEarlier, hasLater: hasLater, labels: labels, onLoadEarlier: onLoadEarlier, onLoadLater: onLoadLater, onSelect: onSelect, renderItem: renderItem, today: today })) : (_jsxs(_Fragment, { children: [mode === "week" ? (_jsx(CalendarWeek, { anchor: anchor, drag: drag, formats: formats, groups: groups, labels: labels, now: now, onCreate: onCreate, onSelect: onSelect, renderItem: renderItem, today: today, timeZone: timeZone })) : null, _jsx(Grid, { anchor: anchor, continuous: mode === "month" && continuousMonth, onMonthRangeChange: onMonthRangeChange, drag: drag, formats: formats, groups: groups, labels: labels, mode: mode, onCreate: onCreate, onSelect: onSelect, renderItem: renderItem, today: today }, mode === "month" && continuousMonth ? anchor : mode)] })) }));
}
//# sourceMappingURL=CalendarBoard.js.map