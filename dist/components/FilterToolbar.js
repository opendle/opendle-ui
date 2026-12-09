import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { classes } from "./classes.js";
const isEmpty = (node) => node === undefined || node === null;
/**
 * The one toolbar of a list view: tabs, then filters, then search and actions.
 * When the row has no room, the tabs stay above the content and the filters,
 * the search and the actions go on the line above them. A narrow toolbar puts
 * each part on its own line.
 */
export function FilterToolbar({ actions, children, className, end, start, }) {
    const hasTabs = !isEmpty(start);
    const hasEnd = !isEmpty(end);
    const hasActions = !isEmpty(actions);
    return (_jsx("div", { className: classes("od-filter-toolbar", className), "data-tabs": hasTabs, children: _jsxs("div", { className: "od-filter-toolbar-row", children: [hasTabs ? _jsx("div", { className: "od-filter-toolbar-tabs", children: start }) : null, _jsxs("div", { className: "od-filter-toolbar-controls", children: [_jsx("div", { className: "od-filter-toolbar-filters", children: children }), hasEnd || hasActions ? (_jsxs("div", { className: "od-filter-toolbar-end", "data-search": hasEnd, children: [hasEnd ? (_jsx("div", { className: "od-filter-toolbar-search", children: end })) : null, hasActions ? (_jsx("div", { className: "od-filter-toolbar-actions", children: actions })) : null] })) : null] })] }) }));
}
//# sourceMappingURL=FilterToolbar.js.map