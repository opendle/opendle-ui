import {
  useCallback,
  useMemo,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

import { chartKeyIndex, chartRangeTicks, chartTicks } from "./chartScale.js";
import { classes } from "./classes.js";

export interface TimeSeriesLine {
  readonly id: string;
  readonly label: string;
  /** The colour slot, from 0, as in `StackedBarChart`. */
  readonly slot: number;
  /** One value for each time of the chart. `null` is no value. */
  readonly values: readonly (number | null)[];
  /**
   * `reference` draws a dashed limit, for example a total, with its label and
   * its last value at the right end.
   */
  readonly kind?: "line" | "reference" | undefined;
}

export interface TimeSeriesSummaryLabels {
  readonly series: string;
  readonly last: string;
  readonly lowest: string;
  readonly highest: string;
}

export interface TimeSeriesChartProps {
  /** The accessible name, for example the metric. */
  readonly label: string;
  /** The times of the values, in milliseconds since the epoch, ascending. */
  readonly times: readonly number[];
  readonly series: readonly TimeSeriesLine[];
  readonly formatValue?: (value: number) => string;
  /** `zero` (default) starts the value axis at zero; `fit` fits the values. */
  readonly domain?: "zero" | "fit";
  /** The smallest top of the value axis, for example 100 for a percentage. */
  readonly max?: number | undefined;
  /** A line breaks where two times are further apart than this, in ms. */
  readonly maxGap?: number | undefined;
  /** The height of the plot, in pixels. */
  readonly height?: number | undefined;
  /** Set false on the upper charts of a stack that share one time axis. */
  readonly timeAxis?: boolean;
  /**
   * The active time index. Give it with `onActiveChange` to move one cursor
   * across several charts.
   */
  readonly active?: number | null | undefined;
  readonly onActiveChange?: (index: number | null) => void;
  readonly locale?: string | undefined;
  readonly summaryLabels?: TimeSeriesSummaryLabels;
  readonly className?: string;
}

const left = 44;
const right = 12;
const top = 8;
const axisHeight = 20;
const minute = 60_000;
const timeSteps = [1, 2, 5, 10, 15, 30, 60, 120, 180, 360, 720, 1440, 2880].map(
  (minutes) => minutes * minute,
);
const defaultSummary: TimeSeriesSummaryLabels = {
  series: "Series",
  last: "Last",
  lowest: "Lowest",
  highest: "Highest",
};
const compact = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const defaultFormat = (value: number) => compact.format(value);

/** Round local times between `start` and `end`, at most one in `space` px. */
function timeTicks(
  start: number,
  end: number,
  width: number,
  space = 88,
): readonly number[] {
  if (!(end > start)) return [start];
  const most = Math.max(1, Math.floor(width / space));
  const step =
    timeSteps.find((candidate) => (end - start) / candidate <= most) ??
    Math.ceil((end - start) / most / (1440 * minute)) * 1440 * minute;
  const offset = -new Date(start).getTimezoneOffset() * minute;
  const ticks: number[] = [];
  for (
    let tick = Math.ceil((start + offset) / step) * step - offset;
    tick <= end;
    tick += step
  )
    ticks.push(tick);
  return ticks;
}

/** The index of the time nearest to `time`. */
function nearest(times: readonly number[], time: number): number {
  let low = 0;
  let high = times.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if ((times[middle] ?? 0) <= time) low = middle;
    else high = middle;
  }
  const after = times[high] ?? 0;
  const before = times[low] ?? 0;
  return after - time < time - before ? high : low;
}

/** The parts of a line without a gap, as lists of time indexes. */
function segments(
  times: readonly number[],
  values: readonly (number | null)[],
  maxGap: number,
): readonly (readonly number[])[] {
  const parts: number[][] = [];
  let part: number[] = [];
  values.forEach((value, index) => {
    const gap = (times[index] ?? 0) - (times[index - 1] ?? -Infinity);
    if (value === null || gap > maxGap) {
      if (part.length > 0) parts.push(part);
      part = [];
    }
    if (value !== null) part.push(index);
  });
  if (part.length > 0) parts.push(part);
  return parts;
}

function lastValue(values: readonly (number | null)[]): number | undefined {
  return values.findLast((value) => value !== null) ?? undefined;
}

interface SeriesMarksProps {
  readonly entry: TimeSeriesLine;
  readonly times: readonly number[];
  readonly maxGap: number;
  readonly x: (index: number) => number;
  readonly y: (value: number) => number;
  readonly baseline: number;
  readonly formatValue: (value: number) => string;
  /** The vertical position of the label of a reference. */
  readonly labelY?: number | undefined;
}

/** The line, its area wash, and the end label of a reference. */
function SeriesMarks({
  baseline,
  entry,
  formatValue,
  labelY,
  maxGap,
  times,
  x,
  y,
}: SeriesMarksProps) {
  const parts = segments(times, entry.values, maxGap);
  const point = (index: number) =>
    `${String(x(index))} ${String(y(entry.values[index] ?? 0))}`;
  const lines = parts.map((part) =>
    part
      .map((index, order) => `${order === 0 ? "M" : "L"}${point(index)}`)
      .join(""),
  );
  if (entry.kind === "reference") {
    const last = lastValue(entry.values);
    const end = parts.at(-1)?.at(-1);
    return (
      <g data-slot={entry.slot}>
        <path className="od-chart-reference" d={lines.join("")} />
        {last === undefined || end === undefined ? null : (
          <text
            className="od-chart-reference-label"
            textAnchor="end"
            x={x(end)}
            y={labelY ?? y(last) - 5}
          >
            {`${entry.label} ${formatValue(last)}`}
          </text>
        )}
      </g>
    );
  }
  return (
    <g data-slot={entry.slot}>
      {parts.map((part, order) => (
        <path
          className="od-chart-area"
          d={`${lines[order] ?? ""}L${String(x(part.at(-1) ?? 0))} ${String(baseline)}L${String(x(part[0] ?? 0))} ${String(baseline)}Z`}
          key={part[0]}
        />
      ))}
      <path className="od-chart-line" d={lines.join("")} />
      {parts.map((part) =>
        part.length === 1 && part[0] !== undefined ? (
          <circle
            className="od-chart-dot"
            cx={x(part[0])}
            cy={y(entry.values[part[0]] ?? 0)}
            key={part[0]}
            r={2}
          />
        ) : null,
      )}
    </g>
  );
}

interface SummaryTableProps {
  readonly label: string;
  readonly labels: TimeSeriesSummaryLabels;
  readonly series: readonly TimeSeriesLine[];
  readonly formatValue: (value: number) => string;
}

/** The last, lowest, and highest value of each series, for a screen reader. */
function SummaryTable({
  formatValue,
  label,
  labels,
  series,
}: SummaryTableProps) {
  return (
    <div className="od-visually-hidden">
      <table>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">{labels.series}</th>
            <th scope="col">{labels.last}</th>
            <th scope="col">{labels.lowest}</th>
            <th scope="col">{labels.highest}</th>
          </tr>
        </thead>
        <tbody>
          {series.map((entry) => {
            const known = entry.values.filter((value) => value !== null);
            const last = lastValue(entry.values);
            return (
              <tr key={entry.id}>
                <th scope="row">{entry.label}</th>
                <td>{last === undefined ? "" : formatValue(last)}</td>
                <td>
                  {known.length === 0 ? "" : formatValue(Math.min(...known))}
                </td>
                <td>
                  {known.length === 0 ? "" : formatValue(Math.max(...known))}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** The value axis steps: from zero, or fitted to the values. */
function valueTicks(
  series: readonly TimeSeriesLine[],
  domain: "zero" | "fit",
  floorMax: number | undefined,
): readonly number[] {
  const known = series.flatMap((entry) =>
    entry.values.filter((value) => value !== null),
  );
  const high = Math.max(floorMax ?? 0, ...known);
  return domain === "fit" && known.length > 0
    ? chartRangeTicks(Math.min(...known), high)
    : chartTicks(high);
}

/**
 * The vertical position of each reference label: above its line, or below
 * it when the label would cover another label or leave the plot.
 */
function referenceLabelYs(
  series: readonly TimeSeriesLine[],
  y: (value: number) => number,
): ReadonlyMap<string, number> {
  const placed = new Map<string, number>();
  const free = (place: number) =>
    place > top + 8 &&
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

interface ValueAxisProps {
  readonly ticks: readonly number[];
  readonly width: number;
  readonly y: (value: number) => number;
  readonly formatValue: (value: number) => string;
}

/** The horizontal grid lines and their values. */
function ValueAxis({ formatValue, ticks, width, y }: ValueAxisProps) {
  return ticks.map((tick, order) => (
    <g key={tick}>
      <line
        className={order === 0 ? "od-chart-axis" : "od-chart-grid"}
        x1={left}
        x2={width - right}
        y1={y(tick)}
        y2={y(tick)}
      />
      <text
        className="od-chart-tick"
        dy="0.32em"
        textAnchor="end"
        x={left - 8}
        y={y(tick)}
      >
        {formatValue(tick)}
      </text>
    </g>
  ));
}

interface TimeAxisProps {
  readonly start: number;
  readonly duration: number;
  readonly width: number;
  readonly height: number;
  readonly format: Intl.DateTimeFormat;
}

/** The round times below the plot. */
function TimeAxis({ duration, format, height, start, width }: TimeAxisProps) {
  const plotWidth = width - left - right;
  return timeTicks(start, start + duration, plotWidth).map((tick) => {
    const at = left + ((tick - start) / duration) * plotWidth;
    return (
      <text
        className="od-chart-tick"
        key={tick}
        // A label at the right end must not leave the chart.
        textAnchor={at > width - 36 ? "end" : "middle"}
        x={Math.min(at, width - 2)}
        y={height - 5}
      >
        {format.format(tick)}
      </text>
    );
  });
}

interface ChartCursorProps {
  readonly series: readonly TimeSeriesLine[];
  readonly active: number;
  readonly x: number;
  readonly plotHeight: number;
  readonly y: (value: number) => number;
}

/** The vertical line at the active time and a point on each line. */
function ChartCursor({ active, plotHeight, series, x, y }: ChartCursorProps) {
  return (
    <g>
      <line
        className="od-chart-cursor"
        x1={x}
        x2={x}
        y1={top}
        y2={top + plotHeight}
      />
      {series.map((entry) => {
        const value = entry.values[active];
        return entry.kind === "reference" ||
          value === null ||
          value === undefined ? null : (
          <circle
            className="od-chart-point"
            cx={x}
            cy={y(value)}
            data-slot={entry.slot}
            key={entry.id}
            r={3.5}
          />
        );
      })}
    </g>
  );
}

interface TimeTooltipProps {
  readonly series: readonly TimeSeriesLine[];
  readonly active: number;
  /** The time, already formatted. */
  readonly time: string;
  readonly x: number;
  readonly width: number;
  readonly formatValue: (value: number) => string;
}

/** The values of all series at the active time. */
function TimeTooltip({
  active,
  formatValue,
  series,
  time,
  width,
  x,
}: TimeTooltipProps) {
  return (
    <div
      className="od-chart-tooltip"
      style={x > width / 2 ? { right: width - x + 10 } : { left: x + 10 }}
    >
      <strong>{time}</strong>
      {series.map((entry) => {
        const value = entry.values[active];
        return value === null || value === undefined ? null : (
          <span className="od-chart-tooltip-row" key={entry.id}>
            <i
              className="od-chart-key"
              data-kind={entry.kind ?? "line"}
              data-slot={entry.slot}
            />
            <b>{formatValue(value)}</b>
            <span className="od-chart-name">{entry.label}</span>
          </span>
        );
      })}
    </div>
  );
}

/**
 * Lines of values over time, on one value axis. Charts in a stack can share
 * the time axis and one cursor: a pointer or the arrow keys give the values
 * of one time, and the chart under the pointer shows them.
 */
export function TimeSeriesChart({
  active: activeProp,
  className,
  domain = "zero",
  formatValue = defaultFormat,
  height: plotHeight = 120,
  label,
  locale,
  max: floorMax,
  maxGap = Infinity,
  onActiveChange,
  series,
  summaryLabels = defaultSummary,
  timeAxis = true,
  times,
}: TimeSeriesChartProps) {
  const [width, setWidth] = useState(640);
  const [ownActive, setOwnActive] = useState<number | null>(null);
  const [hovered, setHovered] = useState(false);
  const active = onActiveChange ? (activeProp ?? null) : ownActive;
  const setActive = onActiveChange ?? setOwnActive;
  const measure = useCallback((plot: HTMLDivElement | null) => {
    if (plot === null || typeof ResizeObserver === "undefined")
      return undefined;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.max(200, Math.round(entry.contentRect.width)));
    });
    observer.observe(plot);
    return () => {
      observer.disconnect();
    };
  }, []);
  const formats = useMemo(() => {
    const span = (times.at(-1) ?? 0) - (times[0] ?? 0);
    const clock = { hour: "2-digit", minute: "2-digit" } as const;
    return {
      axis: new Intl.DateTimeFormat(
        locale,
        span > 1440 * minute
          ? { day: "numeric", month: "short", ...clock }
          : clock,
      ),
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
  const x = (index: number) =>
    left + (((times[index] ?? start) - start) / duration) * plotWidth;
  const y = (value: number) =>
    top + plotHeight - ((value - low) / span) * plotHeight;
  const labelYs = referenceLabelYs(series, y);

  const pointer = (event: PointerEvent<SVGSVGElement>) => {
    if (times.length === 0) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const at = (event.clientX - bounds.left) * (width / bounds.width);
    setHovered(true);
    setActive(nearest(times, start + ((at - left) / plotWidth) * duration));
  };
  const keyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    const next = chartKeyIndex(event.key, active, times.length);
    if (event.key === "Escape") setActive(null);
    if (next === undefined) return;
    event.preventDefault();
    setHovered(true);
    setActive(next);
  };
  const leave = () => {
    setHovered(false);
    setActive(null);
  };
  const activeTime = active === null ? undefined : times[active];
  return (
    <figure className={classes("od-chart od-time-series", className)}>
      <div className="od-chart-plot" ref={measure}>
        {/* react-doctor-disable-next-line react-doctor/no-noninteractive-element-interactions, react-doctor/no-noninteractive-tabindex -- The plot is one keyboard stop: the arrow keys move the time, as a pointer does. */}
        <svg
          aria-label={label}
          height={height}
          onBlur={leave}
          onKeyDown={keyDown}
          onPointerLeave={leave}
          onPointerMove={pointer}
          role="img"
          tabIndex={0}
          viewBox={`0 0 ${String(width)} ${String(height)}`}
        >
          <ValueAxis
            formatValue={formatValue}
            ticks={ticks}
            width={width}
            y={y}
          />
          {timeAxis ? (
            <TimeAxis
              duration={duration}
              format={formats.axis}
              height={height}
              start={start}
              width={width}
            />
          ) : null}
          {series.map((entry) => (
            <SeriesMarks
              baseline={top + plotHeight}
              entry={entry}
              formatValue={formatValue}
              key={entry.id}
              labelY={labelYs.get(entry.id)}
              maxGap={maxGap}
              times={times}
              x={x}
              y={y}
            />
          ))}
          {active === null ? null : (
            <ChartCursor
              active={active}
              plotHeight={plotHeight}
              series={series}
              x={x(active)}
              y={y}
            />
          )}
        </svg>
        {!hovered || active === null || activeTime === undefined ? null : (
          <TimeTooltip
            active={active}
            formatValue={formatValue}
            series={series}
            time={formats.full.format(activeTime)}
            width={width}
            x={x(active)}
          />
        )}
      </div>
      <SummaryTable
        formatValue={formatValue}
        label={label}
        labels={summaryLabels}
        series={series}
      />
    </figure>
  );
}
