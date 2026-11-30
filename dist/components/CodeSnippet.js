import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { classes } from "./classes.js";
import { CopyButton } from "./CopyButton.js";
/** Code that the user copies, for example a command or a configuration. */
export function CodeSnippet({ caption, className, copiedLabel, copyLabel, shell = false, value, }) {
    return (_jsxs("figure", { className: classes("od-code-snippet", className), children: [caption === undefined ? null : _jsx("figcaption", { children: caption }), _jsxs("div", { className: "od-code-snippet-body", children: [_jsx("pre", { "data-shell": shell || undefined, children: _jsx("code", { children: value }) }), _jsx(CopyButton, { className: "od-code-snippet-copy", ...(copiedLabel === undefined ? {} : { copiedLabel }), ...(copyLabel === undefined ? {} : { copyLabel }), value: value })] })] }));
}
//# sourceMappingURL=CodeSnippet.js.map