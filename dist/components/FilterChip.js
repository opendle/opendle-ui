import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { classes } from "./classes.js";
import { Icon } from "./Icon.js";
/**
 * One active filter that is not in the filter row, for example the days of
 * a link from a chart. The button removes it.
 */
export function FilterChip({ children, className, icon, onRemove, removeLabel, }) {
    return (_jsxs("span", { className: classes("od-filter-chip", className), children: [icon === undefined ? null : _jsx(Icon, { name: icon, size: 14 }), _jsx("span", { className: "od-filter-chip-label", children: children }), _jsx("button", { "aria-label": removeLabel, className: "od-filter-chip-remove", onClick: onRemove, title: removeLabel, type: "button", children: _jsx(Icon, { name: "close", size: 14 }) })] }));
}
//# sourceMappingURL=FilterChip.js.map