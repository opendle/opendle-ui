import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useId, useMemo, useState, } from "react";
import { tokenChoices } from "./apiTokenChoices.js";
import { Button } from "./Button.js";
import { Dialog } from "./Dialog.js";
import { TextControl } from "./FormControls.js";
import { InlineAlert } from "./InlineAlert.js";
import { RadioGroup } from "./RadioGroup.js";
import { SecretRevealDialog } from "./SecretRevealDialog.js";
const initialState = {
    name: "",
    values: {},
    pending: false,
    failure: null,
    secret: null,
};
const noChoices = [];
/** Ask for a token name, create the token, then show its secret one time. */
export function CreateTokenDialog({ choices = noChoices, errorMessage, labels, onClose, onCreate, onError, open, permissions, returnFocusRef, }) {
    const formId = useId();
    const [state, setState] = useState(initialState);
    const { failure, name, pending, secret } = state;
    const role = state.role ?? permissions?.defaultRole;
    const shown = useMemo(() => tokenChoices(choices, role), [choices, role]);
    const values = useMemo(() => Object.fromEntries(shown.map((choice) => [
        choice.id,
        state.values[choice.id] ?? choice.defaultValue,
    ])), [shown, state.values]);
    const close = useCallback(() => {
        setState(initialState);
        onClose();
    }, [onClose]);
    const submit = useCallback(async (event) => {
        event.preventDefault();
        const trimmed = name.trim();
        if (trimmed === "" || pending)
            return;
        setState((current) => ({ ...current, pending: true, failure: null }));
        try {
            const created = shown.length > 0
                ? await onCreate(trimmed, role, values)
                : role === undefined
                    ? await onCreate(trimmed)
                    : await onCreate(trimmed, role);
            setState((current) => ({
                ...current,
                pending: false,
                secret: created,
            }));
        }
        catch (error) {
            const message = errorMessage(error);
            onError?.(message);
            setState((current) => ({
                ...current,
                pending: false,
                failure: onError === undefined ? message : null,
            }));
        }
    }, [errorMessage, name, onCreate, onError, pending, role, shown, values]);
    if (open && secret !== null) {
        return (_jsx(SecretRevealDialog, { copiedLabel: labels.copied, copyLabel: labels.copy, doneLabel: labels.done, onClose: close, returnFocusRef: returnFocusRef, secret: secret, secretLabel: labels.secret, title: labels.createdTitle }));
    }
    return (_jsxs(Dialog, { actions: _jsxs(_Fragment, { children: [_jsx(Button, { disabled: pending, onClick: close, variant: "secondary", children: labels.cancel }), _jsx(Button, { disabled: name.trim() === "", loading: pending, form: formId, type: "submit", children: labels.submit })] }), className: "od-token-dialog", closeDisabled: pending, closeLabel: labels.close, onClose: close, open: open, returnFocusRef: returnFocusRef, size: "narrow", title: labels.createTitle, children: [_jsxs("form", { className: "od-token-form", id: formId, onSubmit: (event) => void submit(event), children: [_jsx(TextControl, { autoComplete: "off", "data-dialog-initial-focus": "true", label: labels.name, maxLength: 100, readOnly: pending, onChange: (event) => {
                            const next = event.currentTarget.value;
                            setState((current) => ({ ...current, name: next }));
                        }, value: name }), permissions === undefined || role === undefined ? null : (_jsx(RadioGroup, { disabled: pending, label: labels.role ?? "Role", onChange: (value) => {
                            setState((current) => ({ ...current, role: value }));
                        }, options: permissions.roles.filter((option) => !option.disabled), value: role })), shown.map((choice) => (_jsx(RadioGroup, { disabled: pending, label: choice.label, onChange: (value) => {
                            setState((current) => ({
                                ...current,
                                values: { ...current.values, [choice.id]: value },
                            }));
                        }, options: choice.options, value: values[choice.id] ?? choice.defaultValue }, choice.id)))] }), failure === null ? null : (_jsx(InlineAlert, { tone: "error", children: failure }))] }));
}
//# sourceMappingURL=CreateTokenDialog.js.map