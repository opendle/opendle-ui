import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useRef, useState } from "react";
import { DateTime } from "./DateTime.js";
import { Button } from "./Button.js";
import { Card } from "./Card.js";
import { ConfirmationDialog } from "./ConfirmationDialog.js";
import { CreateTokenDialog } from "./CreateTokenDialog.js";
import { Icon } from "./Icon.js";
import { IconButton } from "./IconButton.js";
import { InlineEditableText } from "./InlineEditableText.js";
import { apiTokenListLabels, } from "./identityLabels.js";
import { ItemList } from "./ItemList.js";
import { ItemRow } from "./ItemRow.js";
import { LoadingIndicator } from "./LoadingIndicator.js";
import { RelativeTime } from "./RelativeTime.js";
import { Section } from "./Section.js";
import { tokenChoices } from "./apiTokenChoices.js";
import { useAsyncAction } from "./useAsyncAction.js";
const dateFormat = { dateStyle: "medium" };
const keyIcon = _jsx(Icon, { name: "key" });
function TokenRow({ choices, errorMessage, icon, item, labels, onError, onRename, onRevoke, permissions, }) {
    const edit = useAsyncAction(errorMessage, onError);
    const roleLabel = labels.role ?? "Role";
    const meta = useMemo(() => (_jsxs(_Fragment, { children: [labels.created, " ", _jsx(DateTime, { format: dateFormat, value: item.createdAt }), item.expiresAt ? (_jsxs(_Fragment, { children: [" · ", labels.expires, " ", _jsx(DateTime, { format: dateFormat, value: item.expiresAt })] })) : null, item.lastUsedAt === undefined ? null : (_jsxs(_Fragment, { children: [" · ", item.lastUsedAt === null ? (labels.neverUsed) : (_jsxs(_Fragment, { children: [labels.lastUsed, " ", _jsx(RelativeTime, { value: item.lastUsedAt })] }))] })), item.roleDetail === undefined ? null : (_jsx("span", { className: "od-token-role-detail", children: item.roleDetail })), edit.failure === null ? null : (_jsx("span", { className: "od-token-error", role: "alert", children: edit.failure }))] })), [edit.failure, item, labels]);
    const actions = useMemo(() => onRevoke === undefined ? null : (_jsx(IconButton, { icon: _jsx(Icon, { name: "trash" }), label: `${labels.revoke}: ${item.name}`, onClick: () => {
            onRevoke(item);
        }, tone: "danger" })), [item, labels, onRevoke]);
    const title = onRename === undefined ? (item.name) : (_jsx(InlineEditableText, { label: `${labels.rename ?? "Rename"}: ${item.name}`, maxLength: 100, onSave: async (name) => {
            const saved = await edit.run(() => onRename(item.id, name));
            if (!saved)
                throw new Error("Rename failed");
        }, value: item.name }));
    return (_jsx(ItemRow, { actions: _jsxs(_Fragment, { children: [permissions === undefined || item.role === undefined ? null : (_jsx("select", { "aria-label": `${roleLabel}: ${item.name}`, className: "od-role-select od-token-role-select", disabled: edit.pending, onChange: (event) => {
                        const role = event.currentTarget.value;
                        void edit.run(() => permissions.onChange(item.id, role));
                    }, value: item.role, children: permissions.roles.map((role) => (_jsx("option", { disabled: role.disabled, value: role.value, children: role.label }, role.value))) })), tokenChoices(choices, item.role).map((choice) => {
                    const value = item.choices?.[choice.id];
                    return value === undefined ? null : (_jsx("select", { "aria-label": `${choice.label}: ${item.name}`, className: "od-role-select od-token-choice-select", disabled: edit.pending, onChange: (event) => {
                            const next = event.currentTarget.value;
                            void edit.run(() => choice.onChange(item.id, next));
                        }, value: value, children: choice.options.map((option) => (_jsx("option", { disabled: option.disabled, value: option.value, children: option.label }, option.value))) }, choice.id));
                }), actions] }), icon: icon, meta: meta, title: title }));
}
const noChoices = [];
/** The API tokens of one account, with create, reveal-once and revoke. */
export function ApiTokenList({ choices = noChoices, errorMessage, help, itemIcon = keyIcon, items, labels = apiTokenListLabels, loading = false, onCreate, onError, onRename, onRevoke, permissions, }) {
    const createButton = useRef(null);
    const [creating, setCreating] = useState(false);
    const [revoking, setRevoking] = useState(null);
    const revoke = useAsyncAction(errorMessage, onError);
    const closeRevoke = () => {
        revoke.reset();
        setRevoking(null);
    };
    const create = onCreate === undefined ? undefined : (_jsx(Button, { icon: _jsx(Icon, { name: "plus", size: 15 }), onClick: () => {
            setCreating(true);
        }, ref: createButton, variant: "secondary", children: labels.create }));
    return (_jsxs(Section, { actions: create, ...(help === undefined ? {} : { help }), title: labels.title, children: [_jsx(Card, { className: "od-api-token-card", children: loading ? (_jsx(LoadingIndicator, { block: true, label: labels.loading ?? labels.title })) : (_jsx(ItemList, { empty: labels.empty, children: items.map((item) => (_jsx(TokenRow, { choices: choices, errorMessage: errorMessage, icon: itemIcon, item: item, labels: labels, ...(onError === undefined ? {} : { onError }), ...(onRename === undefined ? {} : { onRename }), ...(onRevoke === undefined ? {} : { onRevoke: setRevoking }), ...(permissions === undefined ? {} : { permissions }) }, item.id))) })) }), onCreate === undefined ? null : (_jsx(CreateTokenDialog, { choices: choices, errorMessage: errorMessage, ...(onError === undefined ? {} : { onError }), labels: labels, onClose: () => {
                    setCreating(false);
                }, onCreate: onCreate, open: creating, returnFocusRef: createButton, ...(permissions === undefined ? {} : { permissions }) })), onRevoke === undefined ? null : (_jsx(ConfirmationDialog, { cancelLabel: labels.cancel, confirmLabel: labels.revoke, description: revoking?.name ?? "", error: revoke.failure, onCancel: closeRevoke, onConfirm: () => {
                    if (revoking === null)
                        return;
                    void revoke
                        .run(() => onRevoke(revoking.id))
                        .then((done) => {
                        if (done)
                            setRevoking(null);
                    });
                }, open: revoking !== null, pending: revoke.pending, pendingLabel: labels.revoke, title: labels.revokeTitle, tone: "danger" }))] }));
}
//# sourceMappingURL=ApiTokenList.js.map