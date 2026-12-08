import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useId, useLayoutEffect, useRef, } from "react";
import { Icon } from "./Icon.js";
import { IconButton } from "./IconButton.js";
const focusableSelector = 'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, iframe, audio[controls], video[controls], [contenteditable="true"], [tabindex]:not([tabindex="-1"])';
function classes(...values) {
    return values.filter(Boolean).join(" ");
}
function isBackdropClick(dialog, event) {
    if (event.target !== dialog)
        return false;
    const bounds = dialog.getBoundingClientRect();
    return (event.clientX < bounds.left ||
        event.clientX > bounds.right ||
        event.clientY < bounds.top ||
        event.clientY > bounds.bottom);
}
function openModal(dialog) {
    if (dialog.open)
        return;
    if (typeof dialog.showModal === "function") {
        dialog.showModal();
        return;
    }
    dialog.setAttribute("open", "");
}
function closeModal(dialog) {
    if (!dialog?.open)
        return;
    if (typeof dialog.close === "function") {
        dialog.close();
        return;
    }
    dialog.removeAttribute("open");
}
function canReceiveReturnFocus(target, dialog) {
    return Boolean(target?.isConnected &&
        !target.matches(":disabled") &&
        target.closest("[inert]") === null &&
        !dialog?.contains(target));
}
function isReturnFocusCandidate(target, dialog) {
    return Boolean(target?.isConnected && !dialog.contains(target));
}
function restoreFocus(target, shouldRestore) {
    if (!canReceiveReturnFocus(target))
        return;
    const apply = () => {
        if (!shouldRestore() || !canReceiveReturnFocus(target))
            return;
        const active = document.activeElement;
        const activeDialog = active instanceof HTMLElement
            ? active.closest("dialog[open]")
            : null;
        if (activeDialog !== null && !activeDialog.contains(target))
            return;
        if (active instanceof HTMLElement &&
            active !== target &&
            active !== document.body &&
            active !== document.documentElement &&
            active.closest("dialog") === null)
            return;
        target.focus({ preventScroll: true });
    };
    if (typeof requestAnimationFrame === "function")
        requestAnimationFrame(apply);
    else
        apply();
}
function focusInitialElement(dialog, initialFocusRef) {
    const explicitTarget = initialFocusRef?.current;
    if (explicitTarget?.isConnected === true &&
        dialog.contains(explicitTarget) &&
        !explicitTarget.matches(":disabled")) {
        explicitTarget.focus({ preventScroll: true });
        return;
    }
    const chosen = dialog.querySelector("[data-dialog-initial-focus]:not(:disabled)");
    if (chosen !== null) {
        chosen.focus({ preventScroll: true });
        return;
    }
    // The close button holds the first focus without a ring: a ring on open
    // looks like a selected action. The ring shows after the next key press.
    const close = dialog.querySelector("[data-dialog-close]:not(:disabled)");
    if (close !== null) {
        // The native dialog can focus the button first, with its ring.
        if (close.ownerDocument.activeElement === close)
            close.blur();
        close.focus({ preventScroll: true, focusVisible: false });
        return;
    }
    const target = dialog.querySelector(focusableSelector);
    (target ?? dialog).focus({ preventScroll: true });
}
function containTabFocus(dialog, event) {
    if (event.key !== "Tab")
        return;
    const focusable = Array.from(dialog.querySelectorAll(focusableSelector)).filter((element) => element.getClientRects().length > 0 &&
        element.getAttribute("aria-hidden") !== "true");
    const first = focusable.at(0);
    const last = focusable.at(-1);
    if (first === undefined || last === undefined) {
        event.preventDefault();
        dialog.focus({ preventScroll: true });
        return;
    }
    const active = document.activeElement;
    if (event.shiftKey && (active === first || !dialog.contains(active))) {
        event.preventDefault();
        last.focus({ preventScroll: true });
    }
    else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
        event.preventDefault();
        first.focus({ preventScroll: true });
    }
}
/** A controlled native modal with fixed framing and local body scrolling. */
export function Dialog({ actions, actionsClassName, appearance = "default", "aria-describedby": suppliedDescribedBy, "aria-label": ariaLabel, "aria-labelledby": suppliedLabelledBy, bodyClassName, children, className, closeDisabled = false, closeLabel = "Close dialog", description, eyebrow, headerClassName, headerActions, headingLevel = "h2", initialFocusRef, onClose, open, returnFocusRef, restoreFocusOnClose = true, showCloseButton = true, size = "default", title, ...props }) {
    const titleId = useId();
    const descriptionId = useId();
    const dialogRef = useRef(null);
    const triggerRef = useRef(null);
    const latestReturnFocusTargetRef = useRef(null);
    const restoreFocusOnCloseRef = useRef(restoreFocusOnClose);
    const wasOpenRef = useRef(false);
    const Heading = headingLevel;
    const requestClose = useCallback(() => {
        if (!closeDisabled)
            onClose();
    }, [closeDisabled, onClose]);
    const describedBy = [
        description === undefined ? undefined : descriptionId,
        suppliedDescribedBy,
    ]
        .filter(Boolean)
        .join(" ");
    useLayoutEffect(() => {
        restoreFocusOnCloseRef.current = restoreFocusOnClose;
        if (!open)
            return;
        if (!wasOpenRef.current)
            latestReturnFocusTargetRef.current = null;
        const target = returnFocusRef?.current;
        const dialog = dialogRef.current;
        if (dialog && isReturnFocusCandidate(target, dialog)) {
            latestReturnFocusTargetRef.current = target;
        }
    });
    useLayoutEffect(() => {
        const dialog = dialogRef.current;
        if (dialog === null)
            return;
        if (open) {
            const needsModalOpen = !dialog.open;
            if (!wasOpenRef.current) {
                const suppliedTarget = returnFocusRef?.current;
                const active = document.activeElement;
                triggerRef.current = isReturnFocusCandidate(suppliedTarget, dialog)
                    ? suppliedTarget
                    : active instanceof HTMLElement &&
                        canReceiveReturnFocus(active, dialog)
                        ? active
                        : null;
            }
            openModal(dialog);
            if (!wasOpenRef.current || needsModalOpen)
                focusInitialElement(dialog, initialFocusRef);
        }
        else if (wasOpenRef.current) {
            closeModal(dialog);
            const latestTarget = latestReturnFocusTargetRef.current;
            if (restoreFocusOnCloseRef.current)
                restoreFocus(canReceiveReturnFocus(latestTarget, dialog)
                    ? latestTarget
                    : triggerRef.current, () => restoreFocusOnCloseRef.current);
        }
        wasOpenRef.current = open;
    }, [initialFocusRef, open, returnFocusRef]);
    useLayoutEffect(() => () => {
        if (!wasOpenRef.current)
            return;
        const dialog = dialogRef.current;
        closeModal(dialog);
        const latestTarget = latestReturnFocusTargetRef.current;
        if (restoreFocusOnCloseRef.current)
            restoreFocus(canReceiveReturnFocus(latestTarget, dialog ?? undefined)
                ? latestTarget
                : triggerRef.current, () => restoreFocusOnCloseRef.current);
    }, []);
    useLayoutEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog || !open)
            return;
        let lastFocus = null;
        const rememberFocus = () => {
            const active = dialog.ownerDocument.activeElement;
            if (!(active instanceof HTMLElement))
                return;
            const owner = active.closest("dialog");
            if (owner)
                lastFocus = owner === dialog ? active : null;
        };
        rememberFocus();
        const recoverFocus = () => {
            const active = dialog.ownerDocument.activeElement;
            if (dialog.open &&
                lastFocus instanceof HTMLElement &&
                (!lastFocus.isConnected || lastFocus.matches(":disabled")) &&
                (active === lastFocus || active === dialog.ownerDocument.body)) {
                focusInitialElement(dialog, initialFocusRef);
            }
        };
        const observer = new MutationObserver(recoverFocus);
        observer.observe(dialog, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ["disabled"],
        });
        dialog.ownerDocument.addEventListener("focusin", rememberFocus);
        return () => {
            observer.disconnect();
            dialog.ownerDocument.removeEventListener("focusin", rememberFocus);
        };
    }, [initialFocusRef, open]);
    useLayoutEffect(() => {
        const dialog = dialogRef.current;
        if (dialog === null)
            return;
        const handleClick = (event) => {
            if (isBackdropClick(dialog, event))
                requestClose();
        };
        const handleKeyDown = (event) => {
            containTabFocus(dialog, event);
        };
        const handleSubmit = (event) => {
            if (!(event.target instanceof HTMLFormElement))
                return;
            const submitterMethod = event.submitter instanceof HTMLButtonElement ||
                event.submitter instanceof HTMLInputElement
                ? event.submitter.getAttribute("formmethod")
                : null;
            const method = submitterMethod ?? event.target.getAttribute("method");
            if (method?.toLowerCase() !== "dialog")
                return;
            event.preventDefault();
            requestClose();
        };
        dialog.addEventListener("click", handleClick);
        dialog.addEventListener("keydown", handleKeyDown);
        dialog.addEventListener("submit", handleSubmit);
        return () => {
            dialog.removeEventListener("click", handleClick);
            dialog.removeEventListener("keydown", handleKeyDown);
            dialog.removeEventListener("submit", handleSubmit);
        };
    }, [requestClose]);
    return (_jsx(_Fragment, { children: _jsx("dialog", { ...props, "aria-describedby": describedBy || undefined, "aria-label": ariaLabel, "aria-labelledby": ariaLabel === undefined ? (suppliedLabelledBy ?? titleId) : undefined, className: classes("od-dialog", className), "data-appearance": appearance, "data-size": size, onCancel: (event) => {
                event.preventDefault();
                requestClose();
            }, onKeyDown: (event) => {
                props.onKeyDown?.(event);
                if (event.key !== "Escape")
                    return;
                event.stopPropagation();
                // Chrome ignores a prevented cancel on a repeated Escape without
                // user activation. A prevented keydown never requests the close.
                if (closeDisabled)
                    event.preventDefault();
            }, ref: dialogRef, tabIndex: props.tabIndex ?? -1, children: open && appearance === "bare" ? (_jsxs(_Fragment, { children: [_jsx(Heading, { className: "od-visually-hidden", id: titleId, children: title }), description === undefined ? null : (_jsx("div", { className: "od-visually-hidden", id: descriptionId, children: description })), children] })) : open ? (_jsxs(_Fragment, { children: [_jsxs("header", { className: classes("od-dialog-header", headerClassName), children: [_jsxs("div", { children: [eyebrow === undefined ? null : (_jsx("p", { className: "od-dialog-eyebrow", children: eyebrow })), _jsx(Heading, { id: titleId, children: title }), description === undefined ? null : (_jsx("div", { className: "od-dialog-description", id: descriptionId, children: description }))] }), _jsxs("div", { className: "od-dialog-header-actions", children: [headerActions, !showCloseButton ? null : (_jsx(IconButton, { "data-dialog-close": "true", disabled: closeDisabled, icon: _jsx(Icon, { name: "close" }), label: closeLabel, onClick: requestClose }))] })] }), _jsx("div", { className: classes("od-dialog-body", bodyClassName), children: children }), actions === undefined ? null : (_jsx("footer", { className: classes("od-dialog-actions", actionsClassName), children: actions }))] })) : null }) }));
}
//# sourceMappingURL=Dialog.js.map