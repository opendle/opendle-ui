/** The smallest round step (1, 2, 2.5, or 5 times a power of 10) of `rough` or more. */
function roundStep(rough) {
    const power = 10 ** Math.floor(Math.log10(rough));
    return ([1, 2, 2.5, 5, 10]
        .map((factor) => factor * power)
        .find((candidate) => candidate >= rough) ?? rough);
}
/**
 * The index that a key moves the cursor of a chart to: the arrow keys go one
 * step, Home and End go to the ends. `undefined` for another key.
 */
export function chartKeyIndex(key, active, length) {
    const last = length - 1;
    if (last < 0)
        return undefined;
    if (key === "ArrowRight")
        return Math.min(last, (active ?? -1) + 1);
    if (key === "ArrowLeft")
        return Math.max(0, (active ?? length) - 1);
    if (key === "Home")
        return 0;
    if (key === "End")
        return last;
    return undefined;
}
/** Round axis steps for a chart that starts at zero. */
export function chartTicks(max, count = 4) {
    if (!(max > 0))
        return [0, 1];
    const step = roundStep(max / count);
    const ticks = [];
    for (let value = 0; value < max + step; value += step) {
        ticks.push(Number(value.toPrecision(12)));
        if (value >= max)
            break;
    }
    return ticks;
}
/** The number of colours of a chart. */
export const chartSlots = 18;
/**
 * The series with a colour, then one neutral series for all the others, so
 * no colour repeats.
 */
export function foldSeries(series, otherLabel) {
    const kept = series.filter((entry) => entry.slot < chartSlots);
    const rest = series.filter((entry) => entry.slot >= chartSlots);
    if (rest.length === 0)
        return kept;
    const length = Math.max(...rest.map((entry) => entry.values.length));
    return [
        ...kept,
        {
            id: "other",
            label: otherLabel,
            slot: chartSlots,
            values: Array.from({ length }, (_, day) => {
                const values = rest.flatMap((entry) => entry.values[day] ?? []);
                return values.length === 0
                    ? null
                    : values.reduce((sum, value) => sum + value, 0);
            }),
        },
    ];
}
/**
 * Round axis steps that cover `low` to `high`, for a chart that does not
 * start at zero.
 */
export function chartRangeTicks(low, high, count = 4) {
    if (!(high > low))
        return chartRangeTicks(low - 1, low + 1, count);
    const step = roundStep((high - low) / count);
    const ticks = [];
    for (let value = Math.floor(low / step) * step;; value += step) {
        ticks.push(Number(value.toPrecision(12)));
        if (value >= high)
            break;
    }
    return ticks;
}
//# sourceMappingURL=chartScale.js.map