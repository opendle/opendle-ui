import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { authorizationConsentLabels, } from "./agentLabels.js";
import { Avatar } from "./Avatar.js";
import { Button } from "./Button.js";
import { classes } from "./classes.js";
import { SessionCard } from "./SessionPage.js";
/**
 * The OAuth consent of a client: the client and the product marks, the
 * return address, the access choices, then Approve and Deny.
 */
export function AuthorizationConsent({ approveDisabled = false, children, className, clientName, feedback, footer, hostMark, labels: labelChanges, onApprove, onDeny, pending = null, redirectHost, title, }) {
    const labels = { ...authorizationConsentLabels, ...labelChanges };
    return (_jsx(SessionCard, { actions: _jsxs(_Fragment, { children: [_jsx(Button, { disabled: approveDisabled || pending === "deny", loading: pending === "approve", onClick: onApprove, children: labels.approve }), _jsx(Button, { disabled: pending === "approve", loading: pending === "deny", onClick: onDeny, variant: "secondary", children: labels.deny })] }), className: classes("od-consent", className), description: _jsxs(_Fragment, { children: [_jsxs("p", { className: "od-consent-return", children: [labels.returnsTo, " ", _jsx("strong", { children: redirectHost })] }), children === undefined ? null : (_jsx("div", { className: "od-consent-choices", children: children }))] }), feedback: feedback, footer: footer, icon: _jsxs("span", { className: "od-consent-marks", children: [_jsx(Avatar, { name: clientName }), _jsx("span", { "aria-hidden": "true", className: "od-consent-link" }), _jsx("span", { className: "od-consent-host", children: hostMark })] }), title: title }));
}
//# sourceMappingURL=AuthorizationConsent.js.map