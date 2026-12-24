import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ChannelAvatar } from "./ChannelAvatar.js";
import { classes } from "./classes.js";
/**
 * A pill with the channel picture, its network badge and its name. With
 * `onClick`, the chip is a button; with `pressed`, it is a toggle button.
 * Without them, it is static text.
 */
export function ChannelChip({ avatarUrl, children, className, invalid = false, name, network, pressed, size = "default", ...props }) {
    const small = size === "small" || undefined;
    const content = (_jsxs(_Fragment, { children: [_jsx(ChannelAvatar, { name: name, network: network, size: small ? "small" : "default", src: avatarUrl }), _jsx("span", { className: "od-channel-chip-name", children: name }), children] }));
    if (props.onClick === undefined && pressed === undefined)
        return (_jsx("span", { className: classes("od-channel-chip", className), "data-invalid": invalid || undefined, "data-size": small && "small", title: props.title, children: content }));
    return (_jsx("button", { "aria-pressed": pressed, className: classes("od-channel-chip", className), "data-invalid": invalid || undefined, "data-size": small && "small", ...props, type: "button", children: content }));
}
//# sourceMappingURL=ChannelChip.js.map