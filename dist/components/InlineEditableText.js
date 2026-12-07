import { jsx as _jsx } from "react/jsx-runtime";
import { useCallback, useRef, useState, } from "react";
import { classes } from "./classes.js";
/**
 * Text that the user edits in place. A double click, a tap or keyboard
 * activation starts the edit. Enter or blur saves and Escape cancels.
 */
export function InlineEditableText({ allowEmpty = false, className, disabled = false, editOnSingleTap = true, label, maxLength, onClick, onSave, placeholder, saveOnBlur = true, value, }) {
    const [draft, setDraft] = useState(null);
    const [pending, setPending] = useState(false);
    const buttonRef = useRef(null);
    const restoreFocus = useRef(false);
    const cancelingRef = useRef(false);
    const savingRef = useRef(false);
    const focusInput = useCallback((input) => {
        if (input === null)
            return;
        input.focus();
        input.select();
    }, []);
    const focusButton = useCallback((button) => {
        buttonRef.current = button;
        if (button !== null && restoreFocus.current) {
            restoreFocus.current = false;
            button.focus();
        }
    }, []);
    const stop = useCallback((shouldRestoreFocus = true) => {
        restoreFocus.current = shouldRestoreFocus;
        setDraft(null);
    }, []);
    const save = useCallback(async (shouldRestoreFocus = true) => {
        if (savingRef.current)
            return;
        const next = (draft ?? "").trim();
        if ((!allowEmpty && next === "") || next === value) {
            stop(shouldRestoreFocus);
            return;
        }
        savingRef.current = true;
        setPending(true);
        try {
            await onSave(next);
            stop(shouldRestoreFocus);
        }
        catch {
            // The host shows the failure. The editor stays open for a new attempt.
        }
        finally {
            savingRef.current = false;
            setPending(false);
        }
    }, [allowEmpty, draft, onSave, stop, value]);
    if (disabled) {
        return (_jsx("span", { className: classes("od-inline-editable-static", className), children: value }));
    }
    const isEmpty = value === "" && placeholder !== undefined;
    if (draft === null) {
        return (_jsx("button", { "aria-label": label, className: classes("od-inline-editable", className), "data-empty": isEmpty || undefined, onClick: (event) => {
                const pointer = event.nativeEvent;
                const isTouch = pointer instanceof PointerEvent && pointer.pointerType === "touch";
                if (event.detail === 0 || (isTouch && editOnSingleTap)) {
                    cancelingRef.current = false;
                    setDraft(value);
                    return;
                }
                onClick?.(event);
            }, onDoubleClick: (event) => {
                event.stopPropagation();
                cancelingRef.current = false;
                setDraft(value);
            }, ref: focusButton, title: label, type: "button", children: isEmpty ? placeholder : value }));
    }
    return (_jsx("input", { "aria-label": label, className: classes("od-inline-editable-input", className), "data-pending": pending || undefined, readOnly: pending, maxLength: maxLength, onBlur: () => {
            if (cancelingRef.current) {
                cancelingRef.current = false;
                return;
            }
            if (pending || savingRef.current)
                return;
            if (saveOnBlur) {
                void save(false);
            }
            else {
                setDraft(null);
            }
        }, onChange: (event) => {
            setDraft(event.currentTarget.value);
        }, onClick: (event) => {
            event.stopPropagation();
        }, onDoubleClick: (event) => {
            event.stopPropagation();
        }, onKeyDown: (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                void save(true);
            }
            if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                cancelingRef.current = true;
                stop(true);
            }
        }, onMouseDown: (event) => {
            event.stopPropagation();
        }, placeholder: placeholder, ref: focusInput, size: Math.max((draft !== "" ? draft : (placeholder ?? "")).length + 1, 6), value: draft }));
}
//# sourceMappingURL=InlineEditableText.js.map