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
/**
 * Lines of values over time, on one value axis. Charts in a stack can share
 * the time axis and one cursor: a pointer or the arrow keys give the values
 * of one time, and the chart under the pointer shows them.
 */
export declare function TimeSeriesChart({ active: activeProp, className, domain, formatValue, height: plotHeight, label, locale, max: floorMax, maxGap, onActiveChange, series, summaryLabels, timeAxis, times, }: TimeSeriesChartProps): import("react").JSX.Element;
//# sourceMappingURL=TimeSeriesChart.d.ts.map