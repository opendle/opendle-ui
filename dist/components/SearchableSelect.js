import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { useId, useEffect, useMemo, useRef, useState, } from "react";
import { FieldError, FieldHelp, FormField, } from "./Form.js";
import { Icon } from "./Icon.js";
import { useAnchoredListbox } from "./useAnchoredListbox.js";
function normalizeSearchText(value) {
    return value.trim().toLocaleLowerCase();
}
function matchRank(option, normalized) {
    const label = normalizeSearchText(option.label);
    if (label.startsWith(normalized))
        return 0;
    if (label.includes(` ${normalized}`))
        return 1;
    if (label.includes(normalized))
        return 2;
    const extra = normalizeSearchText(`${option.value} ${option.searchText ?? ""} ${option.description ?? ""}`);
    return extra.includes(normalized) ? 3 : -1;
}
function filterOptions(options, query) {
    const normalized = normalizeSearchText(query);
    if (!normalized)
        return options;
    const ranked = [];
    for (const option of options) {
        const rank = matchRank(option, normalized);
        if (rank >= 0)
            ranked.push({ option, rank });
    }
    ranked.sort((a, b) => a.rank - b.rank);
    return ranked.map((entry) => entry.option);
}
function limitOptions(options, maximum, selectedValue, keepSelection) {
    const limited = options.slice(0, maximum);
    if (!keepSelection ||
        limited.some((option) => option.value === selectedValue)) {
        return limited;
    }
    const selected = options.find((option) => option.value === selectedValue);
    if (!selected)
        return limited;
    return [...limited.slice(0, Math.max(0, maximum - 1)), selected];
}
function validateOptions(options) {
    const values = new Set();
    for (const option of options) {
        if (values.has(option.value)) {
            throw new Error("SearchableSelect option values must be unique.");
        }
        values.add(option.value);
    }
}
function enabledIndex(options, start, direction) {
    if (options.length === 0)
        return -1;
    let index = Math.min(Math.max(start, 0), options.length - 1);
    let count = 0;
    while (count < options.length) {
        if (!options[index]?.disabled)
            return index;
        index = (index + direction + options.length) % options.length;
        count += 1;
    }
    return -1;
}
function moveEnabledIndex(options, current, direction) {
    if (options.length === 0)
        return -1;
    let index = current;
    let count = 0;
    while (count < options.length) {
        index = (index + direction + options.length) % options.length;
        if (!options[index]?.disabled)
            return index;
        count += 1;
    }
    return current;
}
function SearchableSelectListbox({ activeOption, hasMore, labelId, listboxId, listboxRef, listSize, noResultsLabel, onCommit, safeActiveIndex, selectedOption, visibleOptions, }) {
    return (_jsxs("select", { ref: listboxRef, popover: "manual", "aria-labelledby": labelId, className: "od-searchable-select-listbox", id: listboxId, onChange: (event) => {
            const option = visibleOptions.find((item) => item.value === event.currentTarget.value);
            if (option)
                onCommit(option);
        }, onPointerDown: (event) => {
            if (!(event.target instanceof HTMLOptionElement))
                return;
            const optionValue = event.target.value;
            const option = visibleOptions.find((item) => item.value === optionValue);
            if (!option)
                return;
            event.preventDefault();
            onCommit(option);
        }, size: listSize, tabIndex: -1, value: activeOption?.value ?? selectedOption?.value ?? "", children: [visibleOptions.map((option, index) => (_jsxs("option", { className: "od-searchable-select-option", "data-active": index === safeActiveIndex || undefined, disabled: option.disabled, id: `${listboxId}-option-${String(index)}`, value: option.value, children: [option.label, option.description ? ` — ${option.description}` : ""] }, option.value))), visibleOptions.length === 0 ? (_jsx("option", { className: "od-searchable-select-empty", disabled: true, children: noResultsLabel })) : null, hasMore ? (_jsx("option", { className: "od-searchable-select-limit", disabled: true, children: "Refine the search to see more options." })) : null] }));
}
function SearchableSelectField({ clearButton, clearableMode, effectiveRequirement, error, errorId, hasError, hasHelp, help, helpId, hideLabel, inputElement, inputId, label, labelId, }) {
    if (hideLabel) {
        return (_jsxs("div", { className: "od-searchable-select-control", children: [_jsx("label", { className: "od-visually-hidden", htmlFor: inputId, id: labelId, children: label }), inputElement, clearButton] }));
    }
    if (clearableMode) {
        return (_jsxs("div", { className: "od-form-field", "data-orientation": "stacked", children: [_jsxs("div", { className: "od-form-field-heading", children: [_jsx("label", { className: "od-form-field-label", htmlFor: inputId, children: _jsx("span", { id: labelId, children: label }) }), effectiveRequirement ? (_jsx("span", { "aria-hidden": "true", className: "od-form-field-requirement", children: effectiveRequirement })) : null] }), _jsxs("div", { className: "od-form-field-control od-searchable-select-control", children: [inputElement, clearButton] }), hasHelp ? _jsx(FieldHelp, { id: helpId, children: help }) : null, hasError ? _jsx(FieldError, { id: errorId, children: error }) : null] }));
    }
    return (_jsx(FormField, { controlId: inputId, error: error, help: help, label: _jsx("span", { id: labelId, children: label }), ...(effectiveRequirement ? { requirement: effectiveRequirement } : {}), children: inputElement }));
}
function SearchableSelectClearButton({ label, onClear, }) {
    return (_jsx("button", { "aria-label": label, className: "od-searchable-select-clear", onClick: onClear, onMouseDown: (event) => {
            event.preventDefault();
        }, title: label, type: "button", children: _jsx(Icon, { name: "close", size: 12 }) }));
}
export function SearchableSelect({ className, clearLabel = "Clear selection", clearValue, disabled = false, error, help, hideLabel = false, id, label, maxVisibleOptions = 50, name, noResultsLabel = "No matching options", onChange, onInputKeyDown, options, placeholder = "Search options", required = false, requirement, value, "aria-describedby": ariaDescribedBy, "aria-invalid": ariaInvalid, }) {
    validateOptions(options);
    if (!Number.isSafeInteger(maxVisibleOptions) || maxVisibleOptions < 1) {
        throw new Error("SearchableSelect maxVisibleOptions must be positive.");
    }
    const generatedInputId = useId();
    const labelId = useId();
    const listboxId = useId();
    const helpId = useId();
    const errorId = useId();
    const inputId = id ?? generatedInputId;
    const inputRef = useRef(null);
    const listboxRef = useRef(null);
    const selectOnMouseUp = useRef(false);
    const [open, setOpen] = useState(false);
    const [draftQuery, setDraftQuery] = useState(null);
    const [activeIndex, setActiveIndex] = useState(-1);
    const selectedOption = options.find((option) => option.value === value);
    const clearOption = clearValue !== undefined
        ? options.find((option) => option.value === clearValue && !option.disabled)
        : undefined;
    const showClear = !disabled && clearOption !== undefined && value !== clearValue;
    const query = draftQuery ?? selectedOption?.label ?? "";
    const filteredOptions = useMemo(() => filterOptions(options, draftQuery ?? ""), [draftQuery, options]);
    const visibleOptions = limitOptions(filteredOptions, maxVisibleOptions, value, draftQuery === null);
    const safeActiveIndex = activeIndex >= 0 && activeIndex < visibleOptions.length ? activeIndex : -1;
    const activeOption = safeActiveIndex >= 0 ? visibleOptions[safeActiveIndex] : undefined;
    const hasUncommittedQuery = draftQuery !== null;
    const selectionInvalid = !disabled &&
        ((required && (!selectedOption || value === "")) ||
            hasUncommittedQuery ||
            (Boolean(value) && !selectedOption));
    useEffect(() => {
        inputRef.current?.setCustomValidity(selectionInvalid ? "Select an option from the list." : "");
    }, [selectionInvalid]);
    const listSize = Math.min(Math.max(visibleOptions.length +
        (visibleOptions.length === 0 ? 1 : 0) +
        (filteredOptions.length > visibleOptions.length ? 1 : 0), 2), 8);
    useAnchoredListbox(open, listSize * 44 + 10, inputRef, listboxRef);
    function openList(selectCurrent = false) {
        if (disabled)
            return;
        const unfilteredOptions = limitOptions(options, maxVisibleOptions, value, true);
        setDraftQuery(null);
        setOpen(true);
        const selectedIndex = unfilteredOptions.findIndex((option) => option.value === value && !option.disabled);
        setActiveIndex(selectedIndex >= 0
            ? selectedIndex
            : enabledIndex(unfilteredOptions, 0, 1));
        if (selectCurrent) {
            inputRef.current?.select();
        }
    }
    function closeList() {
        selectOnMouseUp.current = false;
        setOpen(false);
        setDraftQuery(null);
        setActiveIndex(-1);
    }
    function commit(option) {
        if (disabled || option.disabled)
            return;
        onChange(option.value, option);
        closeList();
    }
    function handleKeyDown(event) {
        if (!disabled) {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                const direction = event.key === "ArrowDown" ? 1 : -1;
                if (!open) {
                    openList();
                }
                else {
                    setActiveIndex((current) => moveEnabledIndex(visibleOptions, current >= 0
                        ? current
                        : direction === 1
                            ? visibleOptions.length - 1
                            : 0, direction));
                }
            }
            else if (event.key === "Home" && open) {
                event.preventDefault();
                setActiveIndex(enabledIndex(visibleOptions, 0, 1));
            }
            else if (event.key === "End" && open) {
                event.preventDefault();
                setActiveIndex(enabledIndex(visibleOptions, visibleOptions.length - 1, -1));
            }
            else if (event.key === "Enter" && open && activeOption) {
                event.preventDefault();
                commit(activeOption);
            }
            else if (event.key === "Escape" && open) {
                event.preventDefault();
                event.stopPropagation();
                closeList();
            }
        }
        onInputKeyDown?.(event);
    }
    const hasHelp = help !== undefined && help !== null && help !== false;
    const hasError = error !== undefined && error !== null && error !== false;
    const customDescribedBy = [
        ariaDescribedBy,
        hasHelp ? helpId : undefined,
        hasError ? errorId : undefined,
    ]
        .filter(Boolean)
        .join(" ") || undefined;
    const needsControlWrapper = hideLabel || clearValue !== undefined;
    const inputElement = (_jsx("input", { ref: inputRef, "aria-activedescendant": open && safeActiveIndex >= 0
            ? `${listboxId}-option-${String(safeActiveIndex)}`
            : undefined, "aria-autocomplete": "list", "aria-controls": open ? listboxId : undefined, "aria-describedby": needsControlWrapper ? customDescribedBy : ariaDescribedBy, "aria-expanded": open, "aria-haspopup": "listbox", "aria-invalid": selectionInvalid || (needsControlWrapper && hasError)
            ? true
            : ariaInvalid, "aria-labelledby": labelId, "aria-required": required || undefined, autoComplete: "off", className: "od-searchable-select-input", disabled: disabled, id: needsControlWrapper ? inputId : undefined, onBlur: closeList, onChange: (event) => {
            const nextQuery = event.currentTarget.value;
            const nextOptions = filterOptions(options, nextQuery).slice(0, maxVisibleOptions);
            setDraftQuery(nextQuery);
            setOpen(true);
            setActiveIndex(enabledIndex(nextOptions, 0, 1));
        }, onClick: () => {
            if (!open)
                openList(true);
        }, onFocus: () => {
            if (!open) {
                selectOnMouseUp.current = true;
                openList(true);
            }
        }, onKeyDown: handleKeyDown, onMouseUp: (event) => {
            if (selectOnMouseUp.current) {
                event.preventDefault();
                selectOnMouseUp.current = false;
                inputRef.current?.select();
            }
        }, placeholder: placeholder, required: required, role: "combobox", type: "search", value: query }));
    const clearButton = !disabled && clearOption !== undefined && value !== clearValue ? (_jsx(SearchableSelectClearButton, { label: clearLabel, onClear: () => {
            commit(clearOption);
            inputRef.current?.focus();
        } })) : null;
    const effectiveRequirement = requirement || required ? (requirement ?? "required") : undefined;
    return (_jsxs("div", { className: ["od-searchable-select", className].filter(Boolean).join(" "), "data-clearable": showClear || undefined, "data-compact": hideLabel || undefined, "data-open": open || undefined, children: [_jsx(SearchableSelectField, { clearButton: clearButton, clearableMode: clearValue !== undefined, effectiveRequirement: effectiveRequirement, error: error, errorId: errorId, hasError: hasError, hasHelp: hasHelp, help: help, helpId: helpId, hideLabel: hideLabel, inputElement: inputElement, inputId: inputId, label: label, labelId: labelId }), name ? (_jsx("input", { disabled: disabled, name: name, type: "hidden", value: value })) : null, open ? (_jsx(SearchableSelectListbox, { activeOption: activeOption, hasMore: filteredOptions.length > visibleOptions.length, labelId: labelId, listboxId: listboxId, listboxRef: listboxRef, listSize: listSize, noResultsLabel: noResultsLabel, onCommit: commit, safeActiveIndex: safeActiveIndex, selectedOption: selectedOption, visibleOptions: visibleOptions })) : null] }));
}
//# sourceMappingURL=SearchableSelect.js.map