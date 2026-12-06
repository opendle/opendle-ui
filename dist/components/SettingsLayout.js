import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useId, useLayoutEffect, useRef, } from "react";
import { classes } from "./classes.js";
/**
 * A settings area: a section navigation in groups, then the open section.
 * The navigation is a column beside the section in a wide container and a
 * row that scrolls horizontally above it in a narrow container.
 */
export function SettingsLayout({ children, className, contentWidth = "default", current, groups, label, onNavigate, title, }) {
    const baseId = useId();
    const navigation = useRef(null);
    // In the row, the link of the open section stays in view.
    useLayoutEffect(() => {
        const element = navigation.current;
        const link = element?.querySelector('[aria-current="page"]');
        if (!element || !link || element.scrollWidth <= element.clientWidth)
            return;
        const offset = link.getBoundingClientRect().left -
            element.getBoundingClientRect().left +
            element.scrollLeft;
        element.scrollLeft = offset - (element.clientWidth - link.offsetWidth) / 2;
    }, [current]);
    return (_jsx("div", { className: classes("od-settings-layout", className), children: _jsxs("div", { className: "od-settings-frame", children: [_jsxs("div", { className: "od-settings-aside", children: [title == null ? null : (_jsx("h1", { className: "od-settings-title", children: title })), _jsx("nav", { "aria-label": label, className: "od-settings-navigation", ref: navigation, children: groups.map((group) => {
                                const headingId = `${baseId}-${group.id}`;
                                return (_jsxs("div", { className: "od-settings-navigation-group", children: [_jsx("span", { className: "od-settings-navigation-heading", id: headingId, children: group.label }), _jsx("ul", { "aria-labelledby": headingId, children: group.items.map((item) => (_jsx("li", { children: _jsxs("a", { "aria-current": item.id === current ? "page" : undefined, className: "od-settings-navigation-link", href: item.href, onClick: onNavigate, children: [item.icon, _jsx("span", { children: item.label })] }) }, item.id))) })] }, group.id));
                            }) })] }), _jsx("div", { className: "od-settings-content", "data-width": contentWidth === "wide" ? "wide" : undefined, children: children })] }) }));
}
//# sourceMappingURL=SettingsLayout.js.map