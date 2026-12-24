import {
  useCallback,
  useId,
  useMemo,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

import {
  chartKeyIndex,
  chartRangeTicks,
  chartTicks,
  foldSeries,
  type ChartSeries,
} from "./chartScale.js";
import { classes } from "./classes.js";
import { useDaySelection, type DayRange } from "./useDaySelection.js";

export interface StackedBarChartProps {
  /** The accessible name, for example the metric. */
  readonly label: string;
  /** The `YYYY-MM-DD` days of the horizontal axis. */
  readonly days: readonly string[];
  readonly series: readonly ChartSeries[];
  readonly formatValue?: (value: number) => string;
  /** The name of the series that holds the series without a colour. */
  readonly otherLabel?: string;
  readonly totalLabel?: string;
  readonly dayLabel?: string;
  readonly locale?: string;
  /**
   * The largest height of the plot, in pixels. A narrow plot is lower, so a
   * phone shows more than one chart at a time.
   */
  readonly height?: number;
  /** Set false when one legend of the page names the series. */
  readonly legend?: boolean;
  /**
   * `bar` (default) for a value of each day, for example the likes of a day;
   * negative values stack below the zero axis.
   * `area` for a level that continues, for example the followers: a day
   * without a value keeps the last known value.
   * `line` for rates or ratios that do not stack across series.
   */
  readonly variant?: "bar" | "area" | "line";
  /**
   * Makes the days selectable: a click, Enter, or a second tap selects one
   * day, and a drag or Shift with the arrow keys selects a range. Gets the
   * first and the last selected day, as `YYYY-MM-DD`.
   */
  readonly onSelectDays?: (selection: {
    readonly from: string;
    readonly to: string;
  }) => void;
  readonly className?: string;
}

const left = 44;
const top = 8;
const bottom = 22;
/** The height of a narrow plot: a share of its width, with a floor. */
const narrowRatio = 0.42;
const lowest = 128;

/** The height of a plot of this width, at most `tallest`. */
function plotHeightFor(width: number, tallest: number): number {
  return Math.min(tallest, Math.max(lowest, Math.round(width * narrowRatio)));
}

/** The smallest width of the tooltip, which stays in the plot. */
const tooltipWidth = 160;
/** A segment of this height or more has a line between it and the next. */
const separatorHeight = 6;
const compact = new Intl.NumberFormat(undefined, {
  notation: "compact",
  maximumFractionDigits: 1,
});
const defaultFormat = (value: number) => compact.format(value);

/** The values to stack: in an area, a missing day keeps the last value. */
function stackValues(
  values: readonly (number | null)[],
  length: number,
  carry: boolean,
): readonly number[] {
  let last = 0;
  return Array.from({ length }, (_, day) => {
    const value = values[day];
    if (value !== null && value !== undefined) last = value;
    return value ?? (carry ? last : 0);
  });
}

/** The last value of a series up to a day, or `undefined`. */
function lastKnown(
  values: readonly (number | null)[],
  day: number,
): number | undefined {
  return (
    values.slice(0, day + 1).findLast((known) => known !== null) ?? undefined
  );
}

/**
 * The value of a series over a range of days: the sum for bars, the change
 * from the first to the last day for an area, or the mean for a line.
 * `undefined` without a value.
 */
function rangeValue(
  values: readonly (number | null)[],
  { first, last }: DayRange,
  variant: "bar" | "area" | "line",
): number | undefined {
  const known = values
    .slice(first, last + 1)
    .filter((value): value is number => value !== null);
  if (variant === "bar")
    return known.length === 0
      ? undefined
      : known.reduce((sum, value) => sum + value, 0);
  if (variant === "line")
    return known.length === 0
      ? undefined
      : known.reduce((sum, value) => sum + value, 0) / known.length;
  const end = lastKnown(values, last);
  if (end === undefined) return undefined;
  return end - (lastKnown(values, first) ?? known[0] ?? end);
}

function dayDate(day: string): Date {
  const [year = 1970, month = 1, date = 1] = day.split("-").map(Number);
  return new Date(year, month - 1, date, 12);
}

/** A day, or a range of days, formatted. */
function rangeText(
  days: readonly string[],
  formats: {
    readonly full: Intl.DateTimeFormat;
    readonly range: Intl.DateTimeFormat;
  },
  { first, last }: DayRange,
): string {
  const from = days[first];
  const to = days[last];
  if (from === undefined || to === undefined) return "";
  return first === last
    ? formats.full.format(dayDate(from))
    : formats.range.formatRange(dayDate(from), dayDate(to));
}

/**
 * The position of the tooltip: next to the day, or on the side of a range
 * with more room, and in the plot.
 */
function tooltipPlace(
  { first, last }: DayRange,
  count: number,
  band: number,
  width: number,
): CSSProperties {
  const before = first === last ? first > count / 2 : first + last > count - 1;
  return before
    ? { right: Math.min(width - left - band * first + 8, width - tooltipWidth) }
    : { left: Math.min(left + band * (last + 1) + 8, width - tooltipWidth) };
}

/** The bottom and the top of one series in the stack, for each day. */
interface Stack {
  readonly entry: ChartSeries;
  readonly from: readonly number[];
  readonly to: readonly number[];
}

interface ChartAreasProps {
  readonly stacks: readonly Stack[];
  readonly active: number | null;
  readonly activeSeries: string | null;
  /** The vertical positions of the top of the plot and of the axis. */
  readonly plotTop: number;
  readonly bottom: number;
  readonly center: (day: number) => number;
  readonly y: (value: number) => number;
}

/** The stacked areas, and the marks of the active day. */
function ChartAreas({
  active,
  activeSeries,
  bottom,
  center,
  plotTop,
  stacks,
  y,
}: ChartAreasProps) {
  return (
    <>
      {stacks.map(({ entry, from, to }) => {
        if (!to.some((value, day) => value > (from[day] ?? 0))) return null;
        const line = to
          .map(
            (value, day) =>
              `${day === 0 ? "M" : "L"}${String(center(day))} ${String(y(value))}`,
          )
          .join("");
        const back = from
          .map((value, day) => `L${String(center(day))} ${String(y(value))}`)
          .toReversed()
          .join("");
        return (
          <g
            data-active={entry.id === activeSeries}
            data-slot={entry.slot}
            key={entry.id}
          >
            <path className="od-chart-area" d={`${line}${back}Z`} />
            <path className="od-chart-line" d={line} />
          </g>
        );
      })}
      {active === null ? null : (
        <g>
          <line
            className="od-chart-cursor"
            x1={center(active)}
            x2={center(active)}
            y1={plotTop}
            y2={bottom}
          />
          {stacks.map(({ entry, from, to }) =>
            (to[active] ?? 0) > (from[active] ?? 0) ? (
              <circle
                className="od-chart-point"
                cx={center(active)}
                cy={y(to[active] ?? 0)}
                data-slot={entry.slot}
                key={entry.id}
                r={entry.id === activeSeries ? 4.5 : 3}
              />
            ) : null,
          )}
        </g>
      )}
    </>
  );
}

interface ChartLinesProps {
  readonly series: readonly ChartSeries[];
  readonly active: number | null;
  readonly activeSeries: string | null;
  readonly plotTop: number;
  readonly bottom: number;
  readonly center: (day: number) => number;
  readonly y: (value: number) => number;
}

/** Non-stacked lines with gaps across missing days, and active-day marks. */
function ChartLines({
  active,
  activeSeries,
  bottom,
  center,
  plotTop,
  series,
  y,
}: ChartLinesProps) {
  return (
    <>
      {series.map((entry) => {
        const parts: number[][] = [];
        let part: number[] = [];
        entry.values.forEach((value, day) => {
          if (value === null) {
            if (part.length > 0) parts.push(part);
            part = [];
          } else {
            part.push(day);
          }
        });
        if (part.length > 0) parts.push(part);
        if (parts.length === 0) return null;
        let path = "";
        const singles: number[] = [];
        for (const segment of parts) {
          if (segment.length === 1) {
            const only = segment[0];
            if (only !== undefined) singles.push(only);
          } else if (segment.length >= 2) {
            path += segment
              .map(
                (day, order) =>
                  `${order === 0 ? "M" : "L"}${String(center(day))} ${String(y(entry.values[day] ?? 0))}`,
              )
              .join("");
          }
        }
        return (
          <g
            data-active={entry.id === activeSeries}
            data-slot={entry.slot}
            key={entry.id}
          >
            {path === "" ? null : <path className="od-chart-line" d={path} />}
            {singles.map((day) => (
              <circle
                className="od-chart-point"
                cx={center(day)}
                cy={y(entry.values[day] ?? 0)}
                data-slot={entry.slot}
                key={day}
                r={entry.id === activeSeries ? 4 : 3}
              />
            ))}
          </g>
        );
      })}
      {active === null ? null : (
        <g>
          <line
            className="od-chart-cursor"
            x1={center(active)}
            x2={center(active)}
            y1={plotTop}
            y2={bottom}
          />
          {series.map((entry) => {
            const value = entry.values[active];
            return value === null || value === undefined ? null : (
              <circle
                className="od-chart-point"
                cx={center(active)}
                cy={y(value)}
                data-slot={entry.slot}
                key={entry.id}
                r={entry.id === activeSeries ? 4.5 : 3}
              />
            );
          })}
        </g>
      )}
    </>
  );
}

interface DayBarProps {
  readonly series: readonly ChartSeries[];
  readonly day: number;
  readonly activeSeries: string | null;
  /** The left side and the width of the bar. */
  readonly x: number;
  readonly width: number;
  readonly y: (value: number) => number;
}

/** The stacked segments of the bar of one day (positive up, negative down). */
function DayBar({ activeSeries, day, series, width, x, y }: DayBarProps) {
  let posBase = 0;
  let negBase = 0;
  return series.map((entry, order) => {
    const value = entry.values[day] ?? 0;
    if (value === 0) return null;
    if (value > 0) {
      const from = y(posBase);
      posBase += value;
      const to = y(posBase);
      const size = from - to;
      const last = !series.some(
        (later, place) => place > order && (later.values[day] ?? 0) > 0,
      );
      // Only the top of the positive bar is round.
      const radius = last ? Math.min(3, width / 2, size) : 0;
      return (
        <g key={entry.id}>
          <path
            className="od-chart-bar"
            data-active={entry.id === activeSeries}
            d={`M${String(x)} ${String(from)}V${String(to + radius)}Q${String(x)} ${String(to)} ${String(x + radius)} ${String(to)}H${String(x + width - radius)}Q${String(x + width)} ${String(to)} ${String(x + width)} ${String(to + radius)}V${String(from)}Z`}
            data-slot={entry.slot}
            data-top={last}
          />
          {last || size < separatorHeight ? null : (
            <line
              className="od-chart-separator"
              x1={x}
              x2={x + width}
              y1={to}
              y2={to}
            />
          )}
        </g>
      );
    }
    const from = y(negBase);
    negBase += value;
    const to = y(negBase);
    const size = to - from;
    const last = !series.some(
      (later, place) => place > order && (later.values[day] ?? 0) < 0,
    );
    // Only the bottom of the negative bar is round.
    const radius = last ? Math.min(3, width / 2, size) : 0;
    return (
      <g key={entry.id}>
        <path
          className="od-chart-bar"
          data-active={entry.id === activeSeries}
          d={`M${String(x)} ${String(from)}V${String(to - radius)}Q${String(x)} ${String(to)} ${String(x + radius)} ${String(to)}H${String(x + width - radius)}Q${String(x + width)} ${String(to)} ${String(x + width)} ${String(to - radius)}V${String(from)}Z`}
          data-slot={entry.slot}
          data-top={last}
        />
        {last || size < separatorHeight ? null : (
          <line
            className="od-chart-separator"
            x1={x}
            x2={x + width}
            y1={to}
            y2={to}
          />
        )}
      </g>
    );
  });
}

interface SelectionBandProps {
  readonly range: DayRange;
  readonly band: number;
  readonly height: number;
}

/** The band over the days of a selection in progress. */
function SelectionBand({ band, height, range }: SelectionBandProps) {
  return (
    <g className="od-chart-selection">
      <rect
        height={height}
        width={band * (range.last - range.first + 1)}
        x={left + band * range.first}
        y={top}
      />
      {[range.first, range.last + 1].map((edge) => (
        <line
          key={edge}
          x1={left + band * edge}
          x2={left + band * edge}
          y1={top}
          y2={top + height}
        />
      ))}
    </g>
  );
}

interface ChartTooltipProps {
  readonly series: readonly ChartSeries[];
  /** The day, or the selected range of days. */
  readonly range: DayRange;
  readonly activeSeries: string | null;
  readonly variant: "bar" | "area" | "line";
  /** The day or the range, already formatted. */
  readonly day: string;
  readonly formatValue: (value: number) => string;
  readonly style: CSSProperties;
}

/**
 * The values of the active day, or of each series over a range of days. The
 * top of the stack comes first.
 */
function ChartTooltip({
  activeSeries,
  day,
  formatValue,
  range,
  series,
  style,
  variant,
}: ChartTooltipProps) {
  const single = range.first === range.last;
  const area = variant === "area";
  return (
    <div className="od-chart-tooltip" style={style}>
      <strong>{day}</strong>
      {series.toReversed().map((entry) => {
        // An area keeps the last known value on a day without one.
        const value = !single
          ? rangeValue(entry.values, range, variant)
          : area
            ? lastKnown(entry.values, range.first)
            : entry.values[range.first];
        return value === null || value === undefined ? null : (
          <span
            className="od-chart-tooltip-row"
            data-active={entry.id === activeSeries}
            key={entry.id}
          >
            <i className="od-chart-key" data-slot={entry.slot} />
            <b>
              {!single && area && value > 0 ? "+" : ""}
              {formatValue(value)}
            </b>
            <span className="od-chart-name">{entry.label}</span>
          </span>
        );
      })}
    </div>
  );
}

interface ChartTableProps {
  readonly label: string;
  readonly dayLabel: string;
  readonly totalLabel: string;
  readonly days: readonly string[];
  readonly series: readonly ChartSeries[];
  readonly totals: readonly number[];
}

/** All values in a table for assistive technology. */
function ChartTable({
  dayLabel,
  days,
  label,
  series,
  totalLabel,
  totals,
}: ChartTableProps) {
  return (
    <div className="od-visually-hidden">
      <table>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">{dayLabel}</th>
            {series.map((entry) => (
              <th key={entry.id} scope="col">
                {entry.label}
              </th>
            ))}
            <th scope="col">{totalLabel}</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day, index) => (
            <tr key={day}>
              <th scope="row">{day}</th>
              {series.map((entry) => (
                <td key={entry.id}>{entry.values[index] ?? ""}</td>
              ))}
              <td>{totals[index]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function buildStacks(
  shown: readonly ChartSeries[],
  dayCount: number,
  area: boolean,
): readonly Stack[] {
  const pos = Array.from({ length: dayCount }, () => 0);
  const neg = Array.from({ length: dayCount }, () => 0);
  return shown.map((entry) => {
    const values = stackValues(entry.values, dayCount, area);
    const from: number[] = [];
    const to: number[] = [];
    values.forEach((value, day) => {
      if (area) {
        const base = pos[day] ?? 0;
        from.push(base);
        const next = base + Math.max(0, value);
        pos[day] = next;
        to.push(next);
      } else if (value < 0) {
        const base = neg[day] ?? 0;
        from.push(base);
        const next = base + value;
        neg[day] = next;
        to.push(next);
      } else {
        const base = pos[day] ?? 0;
        from.push(base);
        const next = base + value;
        pos[day] = next;
        to.push(next);
      }
    });
    return { entry, from, to };
  });
}

function chartDomain(
  shown: readonly ChartSeries[],
  stacks: readonly Stack[],
  line: boolean,
): {
  readonly ticks: readonly number[];
  readonly min: number;
  readonly span: number;
} {
  const values = line
    ? shown.flatMap((entry) =>
        entry.values.filter((value): value is number => value !== null),
      )
    : stacks.flatMap(({ to }) => to);
  const minVal = Math.min(0, ...values);
  const maxVal = Math.max(0, ...values);
  let ticks: readonly number[];
  if (minVal >= 0) {
    ticks = chartTicks(maxVal);
  } else {
    const rangeTicks = chartRangeTicks(minVal, Math.max(0, maxVal));
    ticks = rangeTicks.includes(0)
      ? rangeTicks
      : [...rangeTicks, 0].toSorted((a, b) => a - b);
  }
  const min = ticks[0] ?? 0;
  const max = ticks.at(-1) ?? 1;
  return { ticks, min, span: Math.max(1e-9, max - min) };
}

function seriesAtPointer(
  shown: readonly ChartSeries[],
  stacks: readonly Stack[],
  line: boolean,
  index: number,
  value: number,
): string | null {
  if (line) {
    let nearestId: string | null = null;
    let nearestDistance = Infinity;
    for (const entry of shown) {
      const point = entry.values[index];
      if (point === null || point === undefined) continue;
      const distance = Math.abs(point - value);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestId = entry.id;
      }
    }
    return nearestId;
  }
  const under = stacks.find(({ from, to }) => {
    const start = from[index] ?? 0;
    const end = to[index] ?? 0;
    if (start === end) return false;
    return value >= Math.min(start, end) && value <= Math.max(start, end);
  });
  return under?.entry.id ?? null;
}

/**
 * One value for each day, stacked by series, as bars or as a continuous area.
 * The legend gives the total of each series, a pointer or the arrow keys give
 * the values of one day, and a table has all values for assistive technology.
 * The series under the pointer is marked in the values of the day.
 */
export function StackedBarChart({
  className,
  dayLabel = "Day",
  days,
  formatValue = defaultFormat,
  height: tallest = 200,
  label,
  legend = true,
  locale,
  onSelectDays,
  otherLabel = "Other",
  series,
  totalLabel = "Total",
  variant = "bar",
}: StackedBarChartProps) {
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);
  const [activeSeries, setActiveSeries] = useState<string | null>(null);
  const measure = useCallback((plot: HTMLDivElement | null) => {
    if (plot === null || typeof ResizeObserver === "undefined")
      return undefined;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.max(240, Math.round(entry.contentRect.width)));
    });
    observer.observe(plot);
    return () => {
      observer.disconnect();
    };
  }, []);

  const shown = useMemo(
    () => foldSeries(series, otherLabel),
    [otherLabel, series],
  );
  const formats = useMemo(
    () => ({
      axis: new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }),
      full: new Intl.DateTimeFormat(locale, {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      range: new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    }),
    [locale],
  );
  const area = variant === "area";
  const line = variant === "line";
  const stacks = useMemo(
    () => buildStacks(shown, days.length, area),
    [area, days.length, shown],
  );
  const totals = useMemo(
    () =>
      days.map((_, day) =>
        shown.reduce((sum, entry) => {
          const value = area
            ? (lastKnown(entry.values, day) ?? 0)
            : (entry.values[day] ?? 0);
          return sum + value;
        }, 0),
      ),
    [area, days, shown],
  );
  const { min, span, ticks } = useMemo(
    () => chartDomain(shown, stacks, line),
    [line, shown, stacks],
  );
  const height = plotHeightFor(width, tallest);
  const plotWidth = width - left;
  const plotHeight = height - top - bottom;
  const band = days.length === 0 ? plotWidth : plotWidth / days.length;
  const bar = Math.max(2, Math.min(28, band - (band > 8 ? 4 : 1)));
  const y = (value: number) =>
    top + plotHeight - ((value - min) / span) * plotHeight;
  const labelEvery = Math.max(
    1,
    Math.ceil(days.length / Math.floor(plotWidth / 72)),
  );

  const center = (index: number) => left + band * index + band / 2;

  /** The day under the pointer; with `clamp`, the nearest day. */
  const dayAt = (event: PointerEvent<SVGSVGElement>, clamp: boolean) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const index = Math.floor((event.clientX - bounds.left - left) / band);
    if (clamp && days.length > 0)
      return Math.min(days.length - 1, Math.max(0, index));
    return index < 0 || index >= days.length ? null : index;
  };
  const selection = useDaySelection({
    active,
    count: days.length,
    dayAt,
    onSelect:
      onSelectDays &&
      (({ first, last }) => {
        const from = days[first];
        const to = days[last];
        if (from !== undefined && to !== undefined) onSelectDays({ from, to });
      }),
    setActive,
  });
  const range = selection.range;
  const descriptionId = useId();
  const pointer = (event: PointerEvent<SVGSVGElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const index = dayAt(event, false);
    if (index === null) {
      setActive(null);
      setActiveSeries(null);
      return;
    }
    setActive(index);
    const value =
      min +
      ((top + plotHeight - (event.clientY - bounds.top)) / plotHeight) * span;
    setActiveSeries(seriesAtPointer(shown, stacks, line, index, value));
  };
  const keyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (selection.keyDown(event)) return;
    const next = chartKeyIndex(event.key, active, days.length);
    if (event.key === "Escape") setActive(null);
    if (next === undefined) return;
    event.preventDefault();
    setActiveSeries(null);
    setActive(next);
  };

  const selectable = onSelectDays !== undefined;
  // The tooltip shows a range only when it has more than one day.
  const shownRange =
    range !== null && range.first !== range.last
      ? range
      : active === null
        ? null
        : { first: active, last: active };
  return (
    <figure className={classes("od-chart", className)}>
      <div className="od-chart-plot" ref={measure}>
        {/* react-doctor-disable-next-line react-doctor/no-noninteractive-element-interactions, react-doctor/no-noninteractive-tabindex, react-doctor/no-static-element-interactions -- The plot is one keyboard stop with the role img, or application when the days are selectable: the arrow keys move the day, as a pointer does. */}
        <svg
          aria-describedby={selectable ? descriptionId : undefined}
          aria-label={label}
          height={height}
          data-selectable={selectable || undefined}
          data-variant={variant}
          onBlur={() => {
            selection.cancel();
            setActive(null);
            setActiveSeries(null);
          }}
          onKeyDown={keyDown}
          onPointerCancel={selectable ? selection.cancel : undefined}
          onPointerDown={selectable ? selection.pointerDown : undefined}
          onPointerLeave={(event) => {
            // A touch leaves at its end: the values of the day stay.
            if (selectable && event.pointerType === "touch") return;
            setActive(null);
            setActiveSeries(null);
          }}
          onPointerMove={(event) => {
            pointer(event);
            selection.pointerMove(event);
          }}
          onPointerUp={selectable ? selection.pointerUp : undefined}
          role={selectable ? "application" : "img"}
          tabIndex={0}
          viewBox={`0 0 ${String(width)} ${String(height)}`}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                className={tick === 0 ? "od-chart-axis" : "od-chart-grid"}
                x1={left}
                x2={width}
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
          ))}
          {range === null ? null : (
            <SelectionBand band={band} height={plotHeight} range={range} />
          )}
          {area ? (
            <ChartAreas
              active={active}
              activeSeries={activeSeries}
              bottom={top + plotHeight}
              center={center}
              plotTop={top}
              stacks={stacks}
              y={y}
            />
          ) : line ? (
            <ChartLines
              active={active}
              activeSeries={activeSeries}
              bottom={top + plotHeight}
              center={center}
              plotTop={top}
              series={shown}
              y={y}
            />
          ) : null}
          {days.map((day, index) => {
            const x = left + band * index + (band - bar) / 2;
            return (
              <g data-active={index === active} key={day}>
                {!area && !line && index === active && range === null ? (
                  <rect
                    className="od-chart-band"
                    height={plotHeight}
                    width={band}
                    x={left + band * index}
                    y={top}
                  />
                ) : null}
                {area || line ? null : (
                  <DayBar
                    activeSeries={activeSeries}
                    day={index}
                    series={shown}
                    width={bar}
                    x={x}
                    y={y}
                  />
                )}
                {index % labelEvery === 0 ? (
                  <text
                    className="od-chart-tick"
                    textAnchor="middle"
                    x={left + band * index + band / 2}
                    y={height - 5}
                  >
                    {formats.axis.format(dayDate(day))}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
        {active === null || shownRange === null ? null : (
          <ChartTooltip
            activeSeries={activeSeries}
            day={rangeText(days, formats, shownRange)}
            formatValue={formatValue}
            range={shownRange}
            series={shown}
            style={tooltipPlace(shownRange, days.length, band, width)}
            variant={variant}
          />
        )}
      </div>
      {!legend || shown.length < 2 ? null : (
        <figcaption className="od-chart-legend">
          {shown.map((entry) => (
            <span key={entry.id}>
              <i className="od-chart-swatch" data-slot={entry.slot} />
              <span className="od-chart-name">{entry.label}</span>
              {entry.total === undefined ? null : <b>{entry.total}</b>}
            </span>
          ))}
        </figcaption>
      )}
      {selectable ? (
        <span className="od-visually-hidden" id={descriptionId}>
          {shownRange === null
            ? rangeText(days, formats, { first: 0, last: days.length - 1 })
            : rangeText(days, formats, shownRange)}
        </span>
      ) : null}
      <ChartTable
        dayLabel={dayLabel}
        days={days}
        label={label}
        series={shown}
        totalLabel={totalLabel}
        totals={totals}
      />
    </figure>
  );
}
