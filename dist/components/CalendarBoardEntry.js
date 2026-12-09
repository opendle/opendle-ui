import { jsx as _jsx } from "react/jsx-runtime";
import { CalendarEntry } from "./CalendarEntry.js";
/** One entry of the board: the custom entry of the host, else the standard one. */
export function CalendarBoardEntry({ drag, item, labels, layout = "card", onSelect, renderItem, time, }) {
    const custom = renderItem?.(item, { drag, layout, time });
    if (custom !== undefined) {
        return (_jsx("div", { className: "od-calendar-custom-entry", "data-layout": layout, children: custom }));
    }
    return (_jsx(CalendarEntry, { drag: drag, followUpLabels: labels.followUps, item: item, layout: layout, onSelect: onSelect, stateLabels: labels.states, time: time }));
}
//# sourceMappingURL=CalendarBoardEntry.js.map