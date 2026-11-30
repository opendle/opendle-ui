import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { classes } from "./classes.js";
import { Icon } from "./Icon.js";
/**
 * A field that can have its own value in place of an inherited one, for
 * example the text of one channel over the shared text. An own value shows
 * a quiet mark and a button that returns to the inherited value.
 */
export function OverrideField({ aside, children, className, disabled = false, label, onReset, overridden, resetLabel, resetText = "Reset", }) {
    const mark = overridden ? (_jsxs(_Fragment, { children: [_jsx("span", { "aria-hidden": "true", className: "od-override-field-mark" }), _jsxs("button", { "aria-label": resetLabel, className: "od-override-field-reset", disabled: disabled, onClick: onReset, title: resetLabel, type: "button", children: [_jsx(Icon, { name: "undo", size: 13 }), _jsx("span", { children: resetText })] })] })) : null;
    if (label === undefined)
        return (_jsxs("div", { className: classes("od-override-field", className), "data-layout": "inline", "data-overridden": overridden, children: [_jsx("div", { className: "od-override-field-control", children: children }), mark] }));
    return (_jsxs("div", { className: classes("od-override-field", className), "data-overridden": overridden, children: [_jsxs("div", { className: "od-override-field-heading", children: [_jsx("div", { className: "od-override-field-label", children: label }), mark, aside === undefined ? null : (_jsx("div", { className: "od-override-field-aside", children: aside }))] }), children] }));
}
//# sourceMappingURL=OverrideField.js.map