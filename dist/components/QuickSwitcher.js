import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useId, useRef, useState, } from "react";
import { Dialog } from "./Dialog.js";
import { Icon } from "./Icon.js";
import { LoadingIndicator } from "./LoadingIndicator.js";
const OPTION_SELECTOR = "[data-quick-switcher-option]";
function QuickSwitcherPicture({ imageUrl, label, }) {
    const [failedUrl, setFailedUrl] = useState(null);
    if (imageUrl && failedUrl !== imageUrl) {
        return (_jsx("img", { alt: "", className: "od-quick-switcher-picture", decoding: "async", loading: "lazy", onError: () => {
                setFailedUrl(imageUrl);
            }, src: imageUrl }));
    }
    return (_jsx("span", { "aria-hidden": "true", className: "od-quick-switcher-picture", children: label.trim().slice(0, 1).toUpperCase() }));
}
function isTypingKey(event) {
    if (event.ctrlKey || event.metaKey || event.altKey)
        return false;
    return event.key.length === 1 || event.key === "Backspace";
}
/**
 * A centred search dialog that jumps to a record. The input has the focus
 * when it opens. The arrow keys move between the input and the results in a
 * loop, Enter in the input starts the search, Enter on a result opens it, and
 * Escape closes the dialog. The host owns the data and the search.
 */
export function QuickSwitcher({ empty, label, loading = false, loadingLabel = "Searching", onClose, onQueryChange, onSearch, onSelect, open, placeholder, query, sections, }) {
    const inputRef = useRef(null);
    const resultsRef = useRef(null);
    const headingId = useId();
    const visible = sections.filter((section) => section.items.length > 0);
    const handleKeyDown = (event) => {
        if (event.nativeEvent.isComposing)
            return;
        const input = inputRef.current;
        if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            onClose();
            return;
        }
        if (event.target === input) {
            if (event.key === "Enter") {
                event.preventDefault();
                onSearch(query);
                return;
            }
        }
        else if (isTypingKey(event)) {
            // Typing on a result goes back to the input and types there.
            input?.focus({ preventScroll: true });
            return;
        }
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp")
            return;
        const options = Array.from(resultsRef.current?.querySelectorAll(OPTION_SELECTOR) ?? []);
        if (options.length === 0 || input === null)
            return;
        event.preventDefault();
        const stops = [input, ...options];
        const current = stops.indexOf(event.target);
        const step = event.key === "ArrowDown" ? 1 : -1;
        const next = stops.at((Math.max(current, 0) + step) % stops.length);
        next?.focus({ preventScroll: true });
        next?.scrollIntoView({ block: "nearest" });
    };
    return (_jsx(Dialog, { appearance: "bare", className: "od-quick-switcher", initialFocusRef: inputRef, onClose: onClose, open: open, title: label, children: _jsxs("div", { className: "od-quick-switcher-frame", onKeyDown: handleKeyDown, children: [_jsxs("div", { className: "od-quick-switcher-search", children: [_jsx(Icon, { name: "search", size: 18 }), _jsx("input", { "aria-label": label, autoCapitalize: "off", autoComplete: "off", autoCorrect: "off", enterKeyHint: "search", onChange: (event) => {
                                onQueryChange(event.currentTarget.value);
                            }, placeholder: placeholder ?? label, ref: inputRef, spellCheck: false, type: "search", value: query }), loading ? (_jsx(LoadingIndicator, { label: loadingLabel, size: "small" })) : null] }), visible.length === 0 && (loading || empty === undefined) ? null : (_jsx("div", { "aria-busy": loading, className: "od-quick-switcher-results", ref: resultsRef, children: visible.length === 0
                        ? empty
                        : visible.map((section) => (_jsxs("section", { "aria-labelledby": `${headingId}-${section.id}`, className: "od-quick-switcher-section", children: [_jsx("h3", { id: `${headingId}-${section.id}`, children: section.label }), _jsx("ul", { children: section.items.map((item) => (_jsx("li", { children: _jsxs("a", { className: "od-quick-switcher-option", "data-quick-switcher-option": "", href: item.href, onClick: (event) => {
                                                onSelect(item, event);
                                            }, children: [_jsx(QuickSwitcherPicture, { imageUrl: item.imageUrl, label: item.label }), _jsxs("span", { className: "od-quick-switcher-text", children: [_jsx("span", { className: "od-quick-switcher-label", children: item.label }), item.description ? (_jsx("span", { className: "od-quick-switcher-description", children: item.description })) : null] }), item.meta ? (_jsx("span", { className: "od-quick-switcher-meta", children: item.meta })) : null] }) }, item.id))) })] }, section.id))) }))] }) }));
}
/**
 * Call `onTrigger` for Ctrl+K, or Command+K on a Mac, anywhere in the page,
 * also in a text field. The browser action of the keys does not occur.
 */
export function useQuickSwitcherShortcut(onTrigger, key = "k") {
    const triggerRef = useRef(onTrigger);
    useEffect(() => {
        triggerRef.current = onTrigger;
    });
    useEffect(() => {
        const code = `Key${key.toUpperCase()}`;
        const handle = (event) => {
            if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey)
                return;
            if (event.key.toLowerCase() !== key && event.code !== code)
                return;
            event.preventDefault();
            if (!event.repeat)
                triggerRef.current();
        };
        window.addEventListener("keydown", handle, true);
        return () => {
            window.removeEventListener("keydown", handle, true);
        };
    }, [key]);
}
//# sourceMappingURL=QuickSwitcher.js.map