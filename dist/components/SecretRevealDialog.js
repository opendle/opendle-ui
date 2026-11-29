import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useId } from "react";
import { Button } from "./Button.js";
import { Dialog } from "./Dialog.js";
import { Icon } from "./Icon.js";
import { InlineAlert } from "./InlineAlert.js";
import { secretCopyError, useSecretCopy } from "./useSecretCopy.js";
/** Mount the dialog when a credential is ready. Clear the credential on close. */
export function SecretRevealDialog(props) {
    return _jsx(SecretRevealDialogContent, { ...props }, props.secret);
}
function SecretRevealDialogContent({ title, secret, secretLabel, description = "Copy and save this value now. It is shown only once.", copyLabel = "Copy", copiedLabel = "Copied", doneLabel = "I saved it", onClose, returnFocusRef, }) {
    const labelId = useId();
    const { copy, copyStatus } = useSecretCopy(secret);
    const copied = copyStatus === "copied";
    return (_jsxs(Dialog, { actions: _jsxs(_Fragment, { children: [_jsx(Button, { "data-dialog-initial-focus": "true", icon: _jsx(Icon, { name: copied ? "check" : "copy", size: 16 }), onClick: () => void copy(), variant: "secondary", children: copied ? copiedLabel : copyLabel }), _jsx(Button, { onClick: onClose, children: doneLabel })] }), appearance: "form", className: "od-secret-reveal-dialog", closeDisabled: true, description: description, onClose: onClose, open: true, ...(returnFocusRef === undefined ? {} : { returnFocusRef }), showCloseButton: false, size: "narrow", title: title, children: [_jsxs("figure", { "aria-labelledby": labelId, className: "od-secret-reveal-dialog-value", children: [_jsx("figcaption", { className: "od-secret-reveal-dialog-label", id: labelId, children: secretLabel }), _jsx("div", { className: "od-secret-value", children: _jsx("code", { children: secret }) })] }), _jsx("span", { "aria-live": "polite", className: "od-visually-hidden", children: copied ? copiedLabel : "" }), copyStatus === "failed" ? (_jsx(InlineAlert, { tone: "error", children: secretCopyError })) : null] }));
}
//# sourceMappingURL=SecretRevealDialog.js.map