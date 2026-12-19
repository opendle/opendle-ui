import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useLayoutEffect, useRef, useState } from "react";
import { IconButton } from "./IconButton.js";
import { SearchableSelect, } from "./SearchableSelect.js";
import { useSortableList } from "./useSortableList.js";
function ActionIcon({ kind, }) {
    const path = {
        grip: "M5 4h.01M11 4h.01M5 8h.01M11 8h.01M5 12h.01M11 12h.01",
        up: "M8 13V3M4 7l4-4 4 4",
        down: "M8 3v10M4 9l4 4 4-4",
        remove: "M4 4l8 8M12 4l-8 8",
    }[kind];
    return (_jsx("svg", { "aria-hidden": "true", width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: kind === "grip" ? 2.5 : 1.6, strokeLinecap: "round", strokeLinejoin: "round", children: _jsx("path", { d: path }) }));
}
/** A compact controlled list with searchable additions and accessible reordering. */
export function OrderedChoiceList({ label, addLabel, addPlaceholder, items, options, disabled = false, maxItems, onAdd, onRemove, onReorder, }) {
    const [announcement, setAnnouncement] = useState("");
    const rowRefs = useRef(new Map());
    const addRef = useRef(null);
    const pendingFocus = useRef(null);
    const pendingAddValue = useRef(null);
    const sortable = useSortableList({
        ids: items.map((item) => item.id),
        label: (id) => items.find((item) => item.id === id)?.label ?? "Item",
        disabled,
        onReorder,
    });
    const ids = new Set(items.map((item) => item.id));
    if (ids.size !== items.length ||
        items.some((item) => !item.id.trim() || !item.label.trim()))
        throw new Error("Ordered choices must have unique non-empty IDs and labels.");
    if (maxItems !== undefined &&
        (!Number.isSafeInteger(maxItems) || maxItems < 1))
        throw new Error("Ordered choice maximum must be a positive integer.");
    if (new Set(options.map((option) => option.value)).size !== options.length)
        throw new Error("Ordered choice option values must be unique.");
    const selectedValues = new Set(items.map((item) => item.value));
    const available = options.filter((option) => !selectedValues.has(option.value));
    const canAdd = !disabled &&
        (maxItems === undefined || items.length < maxItems) &&
        available.some((option) => !option.disabled && option.value !== "");
    useLayoutEffect(() => {
        const addedValue = pendingAddValue.current;
        if (addedValue !== null) {
            pendingAddValue.current = null;
            if (!canAdd) {
                pendingFocus.current =
                    [...items].reverse().find((item) => item.value === addedValue)?.id ??
                        null;
            }
        }
        if (pendingFocus.current === null)
            return;
        const row = rowRefs.current.get(pendingFocus.current);
        pendingFocus.current = null;
        const target = row?.querySelector("button:not(:disabled)") ??
            addRef.current?.querySelector("input:not(:disabled)");
        target?.focus({ preventScroll: true });
    }, [items, canAdd]);
    function move(id, targetIndex) {
        if (disabled || targetIndex < 0 || targetIndex >= items.length)
            return;
        const fromIndex = items.findIndex((item) => item.id === id);
        if (fromIndex < 0 || fromIndex === targetIndex)
            return;
        const order = items.map((item) => item.id);
        order.splice(fromIndex, 1);
        order.splice(targetIndex, 0, id);
        pendingFocus.current = id;
        onReorder(order);
        setAnnouncement(`${items[fromIndex]?.label ?? "Item"} moved to position ${String(targetIndex + 1)} of ${String(items.length)}.`);
    }
    return (_jsxs("div", { className: "od-ordered-choice-list", children: [_jsx("ol", { "aria-label": label, className: "od-ordered-choice-items", children: items.map((item, index) => {
                    const sort = sortable.item(item.id);
                    return (_jsxs("li", { className: "od-ordered-choice-item", style: sort.style, "data-sort": sort["data-sort"], ref: (element) => {
                            sort.ref(element);
                            if (element)
                                rowRefs.current.set(item.id, element);
                            else
                                rowRefs.current.delete(item.id);
                        }, children: [items.length > 1 ? (_jsx(IconButton, { className: "od-ordered-choice-handle", "aria-label": `Reorder ${item.label}`, title: `Reorder ${item.label}`, icon: _jsx(ActionIcon, { kind: "grip" }), disabled: disabled, ...sortable.handle(item.id), onClick: () => {
                                    setAnnouncement(`${item.label}. Use the up and down arrow keys to change the position.`);
                                } })) : null, _jsxs("span", { className: "od-ordered-choice-position", "aria-label": `Position ${String(index + 1)}`, children: ["#", index + 1] }), _jsxs("span", { className: "od-ordered-choice-name", children: [_jsx("strong", { children: item.label }), item.detail ? _jsx("span", { children: item.detail }) : null] }), _jsxs("span", { className: "od-ordered-choice-actions", children: [index > 0 ? (_jsx(IconButton, { "aria-label": `Move ${item.label} up`, title: "Move up", icon: _jsx(ActionIcon, { kind: "up" }), disabled: disabled, onClick: () => {
                                            move(item.id, index - 1);
                                        } })) : null, index < items.length - 1 ? (_jsx(IconButton, { "aria-label": `Move ${item.label} down`, title: "Move down", icon: _jsx(ActionIcon, { kind: "down" }), disabled: disabled, onClick: () => {
                                            move(item.id, index + 1);
                                        } })) : null, _jsx(IconButton, { "aria-label": `Remove ${item.label}`, title: "Remove", icon: _jsx(ActionIcon, { kind: "remove" }), disabled: disabled, onClick: () => {
                                            pendingFocus.current =
                                                items[index + 1]?.id ?? items[index - 1]?.id ?? "";
                                            onRemove(item.id);
                                            setAnnouncement(`${item.label} removed.`);
                                        } })] })] }, item.id));
                }) }), _jsx("div", { className: "od-ordered-choice-add", ref: addRef, children: _jsx(SearchableSelect, { label: addLabel, ...(addPlaceholder ? { placeholder: addPlaceholder } : {}), options: available, value: "", disabled: !canAdd, onChange: (value) => {
                        if (!canAdd ||
                            !value ||
                            !available.some((option) => option.value === value && !option.disabled))
                            return;
                        pendingAddValue.current = value;
                        onAdd(value);
                        setAnnouncement(`${options.find((option) => option.value === value)?.label ?? "Item"} added at position ${String(items.length + 1)}.`);
                    } }) }), _jsx("span", { "aria-live": "polite", "aria-atomic": "true", className: "od-visually-hidden", children: announcement }), sortable.status] }));
}
//# sourceMappingURL=OrderedChoiceList.js.map