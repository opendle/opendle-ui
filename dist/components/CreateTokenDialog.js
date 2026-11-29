import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useId, useState } from "react";
import { Button } from "./Button.js";
import { Dialog } from "./Dialog.js";
import { TextControl } from "./FormControls.js";
import { InlineAlert } from "./InlineAlert.js";
import { RadioGroup } from "./RadioGroup.js";
import { SecretValue } from "./SecretValue.js";
const initialState = {
    name: "",
    pending: false,
    failure: null,
    secret: null,
};
function focusWhenShown(button) {
    button?.focus();
}
/** Ask for a token name, create the token, then show its secret one time. */
export function CreateTokenDialog({ errorMessage, labels, onClose, onCreate, onError, open, permissions, }) {
    const formId = useId();
    const [state, setState] = useState(initialState);
    const { failure, name, pending, secret } = state;
    const role = state.role ?? permissions?.defaultRole;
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
            const created = role === undefined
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
    }, [errorMessage, name, onCreate, onError, pending, role]);
    const actions = secret === null ? (_jsxs(_Fragment, { children: [_jsx(Button, { disabled: pending, onClick: close, variant: "secondary", children: labels.cancel }), _jsx(Button, { disabled: name.trim() === "", loading: pending, form: formId, type: "submit", children: labels.submit })] })) : (_jsx(Button, { onClick: close, ref: focusWhenShown, children: labels.done }));
    return (_jsxs(Dialog, { actions: actions, className: "od-token-dialog", closeDisabled: pending, closeLabel: labels.close, onClose: close, open: open, size: "narrow", title: secret === null ? labels.createTitle : labels.createdTitle, children: [secret === null ? (_jsxs("form", { className: "od-token-form", id: formId, onSubmit: (event) => void submit(event), children: [_jsx(TextControl, { autoComplete: "off", "data-dialog-initial-focus": "true", label: labels.name, maxLength: 100, readOnly: pending, onChange: (event) => {
                            const next = event.currentTarget.value;
                            setState((current) => ({ ...current, name: next }));
                        }, value: name }), permissions === undefined || role === undefined ? null : (_jsx(RadioGroup, { disabled: pending, label: labels.role ?? "Role", onChange: (value) => {
                            setState((current) => ({ ...current, role: value }));
                        }, options: permissions.roles.filter((option) => !option.disabled), value: role }))] })) : (_jsx(SecretValue, { copiedLabel: labels.copied, copyLabel: labels.copy, label: labels.secret, value: secret })), failure === null ? null : (_jsx(InlineAlert, { tone: "error", children: failure }))] }));
}
//# sourceMappingURL=CreateTokenDialog.js.map