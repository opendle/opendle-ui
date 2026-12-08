import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useId, useRef, useState, } from "react";
import { Dialog } from "./Dialog.js";
import { Icon } from "./Icon.js";
import { IconButton } from "./IconButton.js";
import { LoadingIndicator } from "./LoadingIndicator.js";
const OPTION_SELECTOR = "[data-quick-switcher-option]";
const SECTION_SELECTOR = ".od-quick-switcher-section";
/** The result links in each column, or in one list when columns stack. */
function optionGroups(results, columns) {
    if (results === null)
        return [];
    const groups = Array.from(results.querySelectorAll(SECTION_SELECTOR), (section) => Array.from(section.querySelectorAll(OPTION_SELECTOR))).filter((group) => group.length > 0);
    const lefts = new Set(groups.map((group) => Math.round(group[0]?.getBoundingClientRect().left ?? 0)));
    return columns && lefts.size > 1 ? groups : [groups.flat()];
}
const SIDE_STEPS = {
    ArrowLeft: -1,
    ArrowRight: 1,
};
/** The next focus target for an arrow key, or null to keep the default. */
function arrowTarget(key, target, input, groups) {
    const first = groups[0] ?? [];
    if (target === input) {
        if (key === "ArrowDown")
            return first[0] ?? null;
        return key === "ArrowUp" ? (first.at(-1) ?? null) : null;
    }
    const column = groups.findIndex((group) => group.includes(target));
    const options = groups[column] ?? [];
    const row = options.indexOf(target);
    // Up and Down go back to the input past the first or the last result.
    if (key === "ArrowDown")
        return options[row + 1] ?? input;
    if (key === "ArrowUp")
        return options[row - 1] ?? input;
    const side = groups[column + (SIDE_STEPS[key] ?? Number.NaN)];
    return side?.[Math.min(row, side.length - 1)] ?? null;
}
/**
 * Call `onSearch` now, or after `delay` without a change. The delayed call
 * does not repeat the last search. The dialog close cancels a pending call.
 */
function useDelayedSearch(open, onSearch, delay) {
    // A stable holder: the effect cleanup clears the latest pending search.
    const timerRef = useRef({});
    const searchedRef = useRef(null);
    const onSearchRef = useRef(onSearch);
    useEffect(() => {
        onSearchRef.current = onSearch;
    });
    useEffect(() => {
        searchedRef.current = null;
        const timer = timerRef.current;
        return () => {
            clearTimeout(timer.id);
        };
    }, [open]);
    const search = (value) => {
        clearTimeout(timerRef.current.id);
        searchedRef.current = value.trim();
        onSearchRef.current(value);
    };
    const schedule = (value) => {
        clearTimeout(timerRef.current.id);
        // The host shows its default content for an empty input.
        if (value.trim() === "")
            searchedRef.current = "";
        if (delay === undefined)
            return;
        timerRef.current.id = setTimeout(() => {
            if (value.trim() !== searchedRef.current)
                search(value);
        }, delay);
    };
    return { search, schedule };
}
function QuickSwitcherPicture({ imageUrl, label, }) {
    const [failedUrl, setFailedUrl] = useState(null);
    if (imageUrl && failedUrl !== imageUrl) {
        return (_jsx("img", { alt: "", className: "od-quick-switcher-picture", decoding: "async", loading: "lazy", onError: () => {
                setFailedUrl(imageUrl);
            }, src: imageUrl }));
    }
    return (_jsx("span", { "aria-hidden": "true", className: "od-quick-switcher-picture", children: label.trim().slice(0, 1).toUpperCase() }));
}
function QuickSwitcherOption({ item, onSelect, }) {
    return (_jsxs("a", { className: "od-quick-switcher-option", "data-quick-switcher-option": "", href: item.href, onClick: (event) => {
            onSelect(item, event);
        }, children: [_jsx(QuickSwitcherPicture, { imageUrl: item.imageUrl, label: item.label }), _jsxs("span", { className: "od-quick-switcher-text", children: [_jsx("span", { className: "od-quick-switcher-label", children: item.label }), item.description ? (_jsx("span", { className: "od-quick-switcher-description", children: item.description })) : null] }), item.meta ? (_jsx("span", { className: "od-quick-switcher-meta", children: item.meta })) : null] }));
}
function QuickSwitcherSectionView({ headingId, onSelect, section, }) {
    return (_jsxs("section", { "aria-labelledby": headingId, className: "od-quick-switcher-section", children: [_jsx("h3", { id: headingId, children: section.label }), section.items.length === 0 ? (_jsx("p", { className: "od-quick-switcher-section-empty", children: section.emptyLabel })) : (_jsx("ul", { children: section.items.map((item) => (_jsx("li", { children: _jsx(QuickSwitcherOption, { item: item, onSelect: onSelect }) }, item.id))) }))] }));
}
function isTypingKey(event) {
    if (event.ctrlKey || event.metaKey || event.altKey)
        return false;
    return event.key.length === 1 || event.key === "Backspace";
}
/**
 * A centred search dialog that jumps to a record. The input has the focus
 * when it opens. Up and Down move between the input and the results in a
 * loop, Left and Right move between columns, Enter in the input starts the
 * search, Enter on a result opens it, and Escape closes the dialog. The host
 * owns the data and the search.
 */
export function QuickSwitcher({ closeLabel = "Close search", empty, label, layout = "list", loading = false, loadingLabel = "Searching", onClose, onQueryChange, onSearch, onSelect, open, placeholder, query, searchDelay, sections, }) {
    const inputRef = useRef(null);
    const resultsRef = useRef(null);
    const { search, schedule } = useDelayedSearch(open, onSearch, searchDelay);
    const headingId = useId();
    const hasItems = sections.some((section) => section.items.length > 0);
    const visible = hasItems
        ? sections.filter((section) => section.items.length > 0 || section.emptyLabel !== undefined)
        : [];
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
                search(query);
                return;
            }
        }
        else if (isTypingKey(event)) {
            // Typing on a result goes back to the input and types there.
            input?.focus({ preventScroll: true });
            return;
        }
        if (!event.key.startsWith("Arrow") || input === null)
            return;
        const groups = optionGroups(resultsRef.current, layout === "columns");
        const next = arrowTarget(event.key, event.target, input, groups);
        if (next === null)
            return;
        event.preventDefault();
        next.focus({ preventScroll: true });
        next.scrollIntoView({ block: "nearest" });
    };
    return (_jsx(Dialog, { appearance: "bare", className: "od-quick-switcher", "data-layout": layout, initialFocusRef: inputRef, onClose: onClose, open: open, title: label, children: _jsxs("div", { className: "od-quick-switcher-frame", onKeyDown: handleKeyDown, children: [_jsxs("div", { className: "od-quick-switcher-search", children: [_jsx(Icon, { name: "search", size: 18 }), _jsx("input", { "aria-label": label, autoCapitalize: "off", autoComplete: "off", autoCorrect: "off", enterKeyHint: "search", onChange: (event) => {
                                const { value } = event.currentTarget;
                                onQueryChange(value);
                                schedule(value);
                            }, placeholder: placeholder ?? label, ref: inputRef, spellCheck: false, type: "search", value: query }), loading ? (_jsx(LoadingIndicator, { label: loadingLabel, size: "small" })) : null, _jsx(IconButton, { className: "od-quick-switcher-close", icon: _jsx(Icon, { name: "close" }), label: closeLabel, onClick: onClose })] }), visible.length === 0 && (loading || empty === undefined) ? null : (_jsx("div", { "aria-busy": loading, className: "od-quick-switcher-results", "data-layout": layout, ref: resultsRef, children: visible.length === 0
                        ? empty
                        : visible.map((section) => (_jsx(QuickSwitcherSectionView, { headingId: `${headingId}-${section.id}`, onSelect: onSelect, section: section }, section.id))) }))] }) }));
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