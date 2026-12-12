import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useMemo, useState, } from "react";
import { chartKeyIndex, chartRangeTicks, chartTicks } from "./chartScale.js";
import { classes } from "./classes.js";
const left = 44;
const right = 12;
const top = 8;
const axisHeight = 20;
const minute = 60_000;
const timeSteps = [1, 2, 5, 10, 15, 30, 60, 120, 180, 360, 720, 1440, 2880].map((minutes) => minutes * minute);
const defaultSummary = {
    series: "Series",
    last: "Last",
    lowest: "Lowest",
    highest: "Highest",
};
const compact = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const defaultFormat = (value) => compact.format(value);
/** Round local times between `start` and `end`, at most one in `space` px. */
function timeTicks(start, end, width, space = 88) {
    if (!(end > start))
        return [start];
    const most = Math.max(1, Math.floor(width / space));
    const step = timeSteps.find((candidate) => (end - start) / candidate <= most) ??
        Math.ceil((end - start) / most / (1440 * minute)) * 1440 * minute;
    const offset = -new Date(start).getTimezoneOffset() * minute;
    const ticks = [];
    for (let tick = Math.ceil((start + offset) / step) * step - offset; tick <= end; tick += step)
        ticks.push(tick);
    return ticks;
}
/** The index of the time nearest to `time`. */
function nearest(times, time) {
    let low = 0;
    let high = times.length - 1;
    while (high - low > 1) {
        const middle = (low + high) >> 1;
        if ((times[middle] ?? 0) <= time)
            low = middle;
        else
            high = middle;
    }
    const after = times[high] ?? 0;
    const before = times[low] ?? 0;
    return after - time < time - before ? high : low;
}
/** The parts of a line without a gap, as lists of time indexes. */
function segments(times, values, maxGap) {
    const parts = [];
    let part = [];
    values.forEach((value, index) => {
        const gap = (times[index] ?? 0) - (times[index - 1] ?? -Infinity);
        if (value === null || gap > maxGap) {
            if (part.length > 0)
                parts.push(part);
            part = [];
        }
        if (value !== null)
            part.push(index);
    });
    if (part.length > 0)
        parts.push(part);
    return parts;
}
function lastValue(values) {
    return values.findLast((value) => value !== null) ?? undefined;
}
/** The line, its area wash, and the end label of a reference. */
function SeriesMarks({ baseline, entry, formatValue, labelY, maxGap, times, x, y, }) {
    const parts = segments(times, entry.values, maxGap);
    const point = (index) => `${String(x(index))} ${String(y(entry.values[index] ?? 0))}`;
    const lines = parts.map((part) => part
        .map((index, order) => `${order === 0 ? "M" : "L"}${point(index)}`)
        .join(""));
    if (entry.kind === "reference") {
        const last = lastValue(entry.values);
        const end = parts.at(-1)?.at(-1);
        return (_jsxs("g", { "data-slot": entry.slot, children: [_jsx("path", { className: "od-chart-reference", d: lines.join("") }), last === undefined || end === undefined ? null : (_jsx("text", { className: "od-chart-reference-label", textAnchor: "end", x: x(end), y: labelY ?? y(last) - 5, children: `${entry.label} ${formatValue(last)}` }))] }));
    }
    return (_jsxs("g", { "data-slot": entry.slot, children: [parts.map((part, order) => (_jsx("path", { className: "od-chart-area", d: `${lines[order] ?? ""}L${String(x(part.at(-1) ?? 0))} ${String(baseline)}L${String(x(part[0] ?? 0))} ${String(baseline)}Z` }, part[0]))), _jsx("path", { className: "od-chart-line", d: lines.join("") }), parts.map((part) => part.length === 1 && part[0] !== undefined ? (_jsx("circle", { className: "od-chart-dot", cx: x(part[0]), cy: y(entry.values[part[0]] ?? 0), r: 2 }, part[0])) : null)] }));
}
/** The last, lowest, and highest value of each series, for a screen reader. */
function SummaryTable({ formatValue, label, labels, series, }) {
    return (_jsx("div", { className: "od-visually-hidden", children: _jsxs("table", { children: [_jsx("caption", { children: label }), _jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { scope: "col", children: labels.series }), _jsx("th", { scope: "col", children: labels.last }), _jsx("th", { scope: "col", children: labels.lowest }), _jsx("th", { scope: "col", children: labels.highest })] }) }), _jsx("tbody", { children: series.map((entry) => {
                        const known = entry.values.filter((value) => value !== null);
                        const last = lastValue(entry.values);
                        return (_jsxs("tr", { children: [_jsx("th", { scope: "row", children: entry.label }), _jsx("td", { children: last === undefined ? "" : formatValue(last) }), _jsx("td", { children: known.length === 0 ? "" : formatValue(Math.min(...known)) }), _jsx("td", { children: known.length === 0 ? "" : formatValue(Math.max(...known)) })] }, entry.id));
                    }) })] }) }));
}
/** The value axis steps: from zero, or fitted to the values. */
function valueTicks(series, domain, floorMax) {
    const known = series.flatMap((entry) => entry.values.filter((value) => value !== null));
    const high = Math.max(floorMax ?? 0, ...known);
    return domain === "fit" && known.length > 0
        ? chartRangeTicks(Math.min(...known), high)
        : chartTicks(high);
}
/**
 * The vertical position of each reference label: above its line, or below
 * it when the label would cover another label or leave the plot.
 */
function referenceLabelYs(series, y) {
    const placed = new Map();
    const free = (place) => place > top + 8 &&
        [...placed.values()].every((other) => Math.abs(other - place) >= 12);
    series
        .flatMap((entry) => {
        const last = lastValue(entry.values);
        return entry.kind !== "reference" || last === undefined
            ? []
            : [{ id: entry.id, at: y(last) }];
    })
        .toSorted((a, b) => a.at - b.at)
        .forEach(({ at, id }) => {
        placed.set(id, free(at - 5) ? at - 5 : at + 13);
    });
    return placed;
}
/** The horizontal grid lines and their values. */
function ValueAxis({ formatValue, ticks, width, y }) {
    return ticks.map((tick, order) => (_jsxs("g", { children: [_jsx("line", { className: order === 0 ? "od-chart-axis" : "od-chart-grid", x1: left, x2: width - right, y1: y(tick), y2: y(tick) }), _jsx("text", { className: "od-chart-tick", dy: "0.32em", textAnchor: "end", x: left - 8, y: y(tick), children: formatValue(tick) })] }, tick)));
}
/** The round times below the plot. */
function TimeAxis({ duration, format, height, start, width }) {
    const plotWidth = width - left - right;
    return timeTicks(start, start + duration, plotWidth).map((tick) => {
        const at = left + ((tick - start) / duration) * plotWidth;
        return (_jsx("text", { className: "od-chart-tick", 
            // A label at the right end must not leave the chart.
            textAnchor: at > width - 36 ? "end" : "middle", x: Math.min(at, width - 2), y: height - 5, children: format.format(tick) }, tick));
    });
}
/** The vertical line at the active time and a point on each line. */
function ChartCursor({ active, plotHeight, series, x, y }) {
    return (_jsxs("g", { children: [_jsx("line", { className: "od-chart-cursor", x1: x, x2: x, y1: top, y2: top + plotHeight }), series.map((entry) => {
                const value = entry.values[active];
                return entry.kind === "reference" ||
                    value === null ||
                    value === undefined ? null : (_jsx("circle", { className: "od-chart-point", cx: x, cy: y(value), "data-slot": entry.slot, r: 3.5 }, entry.id));
            })] }));
}
/** The values of all series at the active time. */
function TimeTooltip({ active, formatValue, series, time, width, x, }) {
    return (_jsxs("div", { className: "od-chart-tooltip", style: x > width / 2 ? { right: width - x + 10 } : { left: x + 10 }, children: [_jsx("strong", { children: time }), series.map((entry) => {
                const value = entry.values[active];
                return value === null || value === undefined ? null : (_jsxs("span", { className: "od-chart-tooltip-row", children: [_jsx("i", { className: "od-chart-key", "data-kind": entry.kind ?? "line", "data-slot": entry.slot }), _jsx("b", { children: formatValue(value) }), _jsx("span", { className: "od-chart-name", children: entry.label })] }, entry.id));
            })] }));
}
/**
 * Lines of values over time, on one value axis. Charts in a stack can share
 * the time axis and one cursor: a pointer or the arrow keys give the values
 * of one time, and the chart under the pointer shows them.
 */
export function TimeSeriesChart({ active: activeProp, className, domain = "zero", formatValue = defaultFormat, height: plotHeight = 120, label, locale, max: floorMax, maxGap = Infinity, onActiveChange, series, summaryLabels = defaultSummary, timeAxis = true, times, }) {
    const [width, setWidth] = useState(640);
    const [ownActive, setOwnActive] = useState(null);
    const [hovered, setHovered] = useState(false);
    const active = onActiveChange ? (activeProp ?? null) : ownActive;
    const setActive = onActiveChange ?? setOwnActive;
    const measure = useCallback((plot) => {
        if (plot === null || typeof ResizeObserver === "undefined")
            return undefined;
        const observer = new ResizeObserver(([entry]) => {
            if (entry)
                setWidth(Math.max(200, Math.round(entry.contentRect.width)));
        });
        observer.observe(plot);
        return () => {
            observer.disconnect();
        };
    }, []);
    const formats = useMemo(() => {
        const span = (times.at(-1) ?? 0) - (times[0] ?? 0);
        const clock = { hour: "2-digit", minute: "2-digit" };
        return {
            axis: new Intl.DateTimeFormat(locale, span > 1440 * minute
                ? { day: "numeric", month: "short", ...clock }
                : clock),
            full: new Intl.DateTimeFormat(locale, {
                day: "numeric",
                month: "short",
                ...clock,
                second: "2-digit",
            }),
        };
    }, [locale, times]);
    const ticks = valueTicks(series, domain, floorMax);
    const low = ticks[0] ?? 0;
    const span = (ticks.at(-1) ?? 1) - low || 1;
    const height = top + plotHeight + (timeAxis ? axisHeight : 4);
    const plotWidth = width - left - right;
    const start = times[0] ?? 0;
    const duration = (times.at(-1) ?? 0) - start || 1;
    const x = (index) => left + (((times[index] ?? start) - start) / duration) * plotWidth;
    const y = (value) => top + plotHeight - ((value - low) / span) * plotHeight;
    const labelYs = referenceLabelYs(series, y);
    const pointer = (event) => {
        if (times.length === 0)
            return;
        const bounds = event.currentTarget.getBoundingClientRect();
        const at = (event.clientX - bounds.left) * (width / bounds.width);
        setHovered(true);
        setActive(nearest(times, start + ((at - left) / plotWidth) * duration));
    };
    const keyDown = (event) => {
        const next = chartKeyIndex(event.key, active, times.length);
        if (event.key === "Escape")
            setActive(null);
        if (next === undefined)
            return;
        event.preventDefault();
        setHovered(true);
        setActive(next);
    };
    const leave = () => {
        setHovered(false);
        setActive(null);
    };
    const activeTime = active === null ? undefined : times[active];
    return (_jsxs("figure", { className: classes("od-chart od-time-series", className), children: [_jsxs("div", { className: "od-chart-plot", ref: measure, children: [_jsxs("svg", { "aria-label": label, height: height, onBlur: leave, onKeyDown: keyDown, onPointerLeave: leave, onPointerMove: pointer, role: "img", tabIndex: 0, viewBox: `0 0 ${String(width)} ${String(height)}`, children: [_jsx(ValueAxis, { formatValue: formatValue, ticks: ticks, width: width, y: y }), timeAxis ? (_jsx(TimeAxis, { duration: duration, format: formats.axis, height: height, start: start, width: width })) : null, series.map((entry) => (_jsx(SeriesMarks, { baseline: top + plotHeight, entry: entry, formatValue: formatValue, labelY: labelYs.get(entry.id), maxGap: maxGap, times: times, x: x, y: y }, entry.id))), active === null ? null : (_jsx(ChartCursor, { active: active, plotHeight: plotHeight, series: series, x: x(active), y: y }))] }), !hovered || active === null || activeTime === undefined ? null : (_jsx(TimeTooltip, { active: active, formatValue: formatValue, series: series, time: formats.full.format(activeTime), width: width, x: x(active) }))] }), _jsx(SummaryTable, { formatValue: formatValue, label: label, labels: summaryLabels, series: series })] }));
}
//# sourceMappingURL=TimeSeriesChart.js.map