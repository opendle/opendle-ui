import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useId, useState } from "react";
import { Button } from "./Button.js";
import { classes } from "./classes.js";
import { Dialog } from "./Dialog.js";
import { TextControl } from "./FormControls.js";
import { inviteMemberDialogLabels, } from "./memberLabels.js";
import { RadioGroup } from "./RadioGroup.js";
import { SecretRevealDialog } from "./SecretRevealDialog.js";
function initialState(defaultRole) {
    return {
        email: "",
        role: defaultRole,
        pending: false,
        error: null,
        link: null,
    };
}
/** Invite a member by email address and role, optionally revealing a one-time link. */
export function InviteMemberDialog({ className, defaultRole, errorMessage, labels: partialLabels, onClose, onInvite, open, roles, title, }) {
    const labels = { ...inviteMemberDialogLabels, ...partialLabels };
    const formId = useId();
    const [state, setState] = useState(() => initialState(defaultRole));
    const { email, error, link, pending, role } = state;
    const address = email.trim();
    function resetAndClose() {
        if (pending)
            return;
        setState(initialState(defaultRole));
        onClose();
    }
    async function submit(event) {
        event.preventDefault();
        if (pending || address === "")
            return;
        setState((current) => ({ ...current, pending: true, error: null }));
        try {
            const created = await onInvite(address, role);
            if (typeof created === "string" && created !== "") {
                setState((current) => ({ ...current, pending: false, link: created }));
            }
            else {
                setState(initialState(defaultRole));
                onClose();
            }
        }
        catch (failure) {
            setState((current) => ({
                ...current,
                pending: false,
                error: errorMessage(failure),
            }));
        }
    }
    if (open && link !== null) {
        return (_jsx(SecretRevealDialog, { copiedLabel: labels.copied, copyLabel: labels.copy, description: labels.createdDescription, doneLabel: labels.done, onClose: resetAndClose, secret: link, secretLabel: labels.linkLabel, title: labels.createdTitle }));
    }
    return (_jsx(Dialog, { actions: _jsxs(_Fragment, { children: [_jsx(Button, { disabled: pending, onClick: resetAndClose, variant: "secondary", children: labels.cancel }), _jsx(Button, { disabled: address === "", form: formId, loading: pending, type: "submit", children: labels.submit })] }), appearance: "form", className: classes("od-invite-dialog", className), closeDisabled: pending, closeLabel: labels.close, onClose: resetAndClose, open: open, size: "narrow", title: title, children: _jsxs("form", { className: "od-invite-form", id: formId, noValidate: true, onSubmit: (event) => {
                void submit(event);
            }, children: [_jsx(TextControl, { autoCapitalize: "none", autoComplete: "off", "data-dialog-initial-focus": "true", ...(error === null ? {} : { error }), label: labels.email, maxLength: 254, onChange: (event) => {
                        const next = event.currentTarget.value;
                        setState((current) => ({ ...current, email: next, error: null }));
                    }, readOnly: pending, spellCheck: false, type: "email", value: email }), _jsx(RadioGroup, { disabled: pending, label: labels.role, onChange: (next) => {
                        setState((current) => ({ ...current, role: next }));
                    }, options: roles, value: role })] }) }));
}
//# sourceMappingURL=InviteMemberDialog.js.map