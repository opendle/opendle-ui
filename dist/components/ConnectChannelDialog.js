import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useId, useState, } from "react";
import { Button } from "./Button.js";
import { Dialog } from "./Dialog.js";
import { TextControl } from "./FormControls.js";
import { Icon, NetworkIcon } from "./Icon.js";
import { InlineAlert } from "./InlineAlert.js";
import { SearchField } from "./SearchField.js";
import { useAsyncAction } from "./useAsyncAction.js";
const noConnectionProviders = [];
/** Select a network, then go to its authorization or give an app password. */
export function ConnectChannelDialog({ connectionProviders = noConnectionProviders, errorMessage, handle: initialHandle = "", labels, network = null, networks, onClose, onError, onPasswordConnect, open, title, }) {
    const formId = useId();
    const [selected, setSelected] = useState(null);
    const [handle, setHandle] = useState(initialHandle);
    const [password, setPassword] = useState("");
    const connect = useAsyncAction(errorMessage, onError);
    const current = selected ?? network;
    const form = networks.find((entry) => entry.network === current) ?? null;
    const close = () => {
        setSelected(null);
        setHandle("");
        setPassword("");
        connect.reset();
        onClose();
    };
    const submit = (event) => {
        event.preventDefault();
        if (form === null || connect.pending)
            return;
        void connect
            .run(() => onPasswordConnect(form.network, handle.trim(), password))
            .then((done) => {
            if (done)
                close();
        });
    };
    return (_jsxs(Dialog, { actions: form === null ? undefined : (_jsxs(_Fragment, { children: [network === null ? (_jsx(Button, { disabled: connect.pending, onClick: () => {
                        setSelected(null);
                        connect.reset();
                    }, variant: "quiet", children: labels.back })) : null, _jsx(Button, { disabled: handle.trim() === "" || password === "", loading: connect.pending, form: formId, type: "submit", children: labels.submit })] })), className: "od-connect-dialog", closeDisabled: connect.pending, closeLabel: labels.close, onClose: close, open: open, size: "narrow", title: form === null ? labels.connectTitle : (title ?? form.label), children: [form === null ? (_jsx(ConnectChoiceList, { choices: connectChoices(connectionProviders, networks, (entry) => {
                    close();
                    entry.onSelect();
                }, setSelected), labels: labels })) : (_jsxs("form", { className: "od-connect-form", id: formId, onSubmit: submit, children: [_jsx(TextControl, { autoCapitalize: "none", autoComplete: "username", "data-dialog-initial-focus": "true", label: labels.handle, onChange: (event) => {
                            setHandle(event.currentTarget.value);
                        }, spellCheck: false, value: handle }), _jsx(TextControl, { autoComplete: "off", label: labels.password, type: "password", onChange: (event) => {
                            setPassword(event.currentTarget.value);
                        }, spellCheck: false, value: password })] })), connect.failure === null ? null : (_jsx(InlineAlert, { tone: "error", children: connect.failure }))] }));
}
function connectChoices(providers, networks, selectProvider, selectNetwork) {
    return [
        ...providers.map((entry) => ({
            id: `provider-${entry.id}`,
            label: entry.label,
            ...(entry.description === undefined
                ? {}
                : { description: entry.description }),
            mark: (_jsx("span", { className: "od-connect-option-icon", children: entry.icon ?? _jsx(Icon, { name: "link", size: 16 }) })),
            select: () => {
                selectProvider(entry);
            },
        })),
        ...networks.map((entry) => ({
            id: `network-${entry.id ?? entry.network}`,
            label: entry.label,
            ...(entry.description === undefined
                ? {}
                : { description: entry.description }),
            mark: _jsx(NetworkIcon, { badge: true, network: entry.network }),
            ...(entry.href === undefined ? {} : { href: entry.href }),
            select: () => {
                selectNetwork(entry.network);
            },
        })),
    ].toSorted((first, second) => first.label.localeCompare(second.label));
}
function activate(choice) {
    if (choice.href === undefined)
        choice.select();
    else
        window.location.assign(choice.href);
}
/** A search field that filters the choices and moves through them. */
function ConnectChoiceList({ choices, labels, }) {
    const listId = useId();
    const [query, setQuery] = useState("");
    const [active, setActive] = useState(0);
    const needle = query.trim().toLocaleLowerCase();
    const visible = choices.filter((choice) => choice.label.toLocaleLowerCase().includes(needle));
    const current = visible.length === 0 ? -1 : Math.min(active, visible.length - 1);
    const optionId = (index) => `${listId}-${String(index)}`;
    const move = (index) => {
        setActive(index);
        document
            .getElementById(optionId(index))
            ?.scrollIntoView({ block: "nearest" });
    };
    const keyDown = (event) => {
        const last = visible.length - 1;
        if (last < 0)
            return;
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (event.key === "ArrowDown")
                move(current >= last ? 0 : current + 1);
            else
                move(current <= 0 ? last : current - 1);
            return;
        }
        const choice = visible[current];
        if (event.key === "Enter" && choice !== undefined) {
            event.preventDefault();
            activate(choice);
        }
    };
    return (_jsxs("div", { className: "od-connect-picker", children: [_jsx(SearchField, { "aria-activedescendant": current < 0 ? undefined : optionId(current), "aria-autocomplete": "list", "aria-controls": listId, "aria-expanded": true, autoComplete: "off", className: "od-connect-search", "data-dialog-initial-focus": "true", label: labels.searchNetworks, onChange: (event) => {
                    setQuery(event.currentTarget.value);
                    setActive(0);
                }, onKeyDown: keyDown, role: "combobox", spellCheck: false, value: query }), _jsxs("div", { className: "od-connect-results", style: { "--od-connect-rows": choices.length }, children: [_jsx("ul", { "aria-label": labels.connectTitle, className: "od-connect-options", id: listId, onMouseDown: (event) => {
                            event.preventDefault();
                        }, role: "listbox", children: visible.map((choice, index) => (_jsxs("li", { "aria-selected": index === current, className: "od-connect-option", "data-active": index === current || undefined, id: optionId(index), onClick: () => {
                                activate(choice);
                            }, onPointerMove: () => {
                                if (index !== current)
                                    setActive(index);
                            }, role: "option", children: [choice.mark, _jsxs("span", { className: "od-connect-option-text", children: [_jsx("span", { children: choice.label }), choice.description === undefined ? null : (_jsx("span", { className: "od-connect-option-description", children: choice.description }))] }), _jsx(Icon, { name: choice.href === undefined ? "chevron-right" : "external-link", size: 15 })] }, choice.id))) }), _jsx("p", { className: "od-connect-empty", role: "status", children: visible.length === 0 ? labels.noNetworks : null })] })] }));
}
//# sourceMappingURL=ConnectChannelDialog.js.map