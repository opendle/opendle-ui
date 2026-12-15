import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { classes } from "./classes.js";
import { profileUrl } from "./networks.js";
/** The handles without `@`, each one time in any case. */
function bareHandles(handles) {
    const found = new Map();
    for (const handle of handles) {
        const bare = handle.trim().replace(/^@+/, "");
        if (bare !== "" && !found.has(bare.toLowerCase()))
            found.set(bare.toLowerCase(), bare);
    }
    return [...found.values()];
}
/**
 * Account handles on one line, each as `@handle` in the case that the host
 * gives. A handle is a link to its profile when the network has a stable
 * profile address.
 */
export function HandleList({ className, handles, label, network, }) {
    return (_jsx("ul", { "aria-label": label, className: classes("od-handle-list", className), children: bareHandles(handles).map((bare) => {
            const url = profileUrl(network, bare);
            return (_jsx("li", { children: url === null ? (_jsxs("span", { className: "od-handle", children: ["@", bare] })) : (_jsxs("a", { className: "od-handle", href: url, rel: "noreferrer", target: "_blank", children: ["@", bare] })) }, bare.toLowerCase()));
        }) }));
}
//# sourceMappingURL=HandleList.js.map