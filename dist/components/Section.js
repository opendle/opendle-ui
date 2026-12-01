import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useId } from "react";
import { classes } from "./classes.js";
import { Icon } from "./Icon.js";
/** A titled part of a page. */
export function Section({ actions, children, className, help, id, title, }) {
    const headingId = useId();
    return (_jsxs("section", { "aria-labelledby": headingId, className: classes("od-section", className), id: id, children: [_jsxs("div", { className: "od-section-heading", children: [help === undefined ? (_jsx("h2", { id: headingId, children: title })) : (_jsxs("div", { className: "od-section-title", children: [_jsx("h2", { id: headingId, children: title }), _jsx("a", { "aria-label": help.label, className: "od-icon-button od-section-help", href: help.href, rel: "noreferrer", target: "_blank", title: help.label, children: _jsx(Icon, { name: "help", size: 16 }) })] })), actions] }), children] }));
}
//# sourceMappingURL=Section.js.map