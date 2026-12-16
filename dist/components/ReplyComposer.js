import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef, useState } from "react";
import { ActionMenu } from "./ActionMenu.js";
import { AutoGrowTextarea } from "./AutoGrowTextarea.js";
import { Avatar } from "./Avatar.js";
import { Button } from "./Button.js";
import { CharacterCount } from "./CharacterCount.js";
import { characterCount } from "./characterLength.js";
import { EmojiPicker } from "./EmojiPicker.js";
import { Icon } from "./Icon.js";
import { InlineAlert } from "./InlineAlert.js";
import { SavedReplyPicker } from "./SavedReplyPicker.js";
import { useAsyncAction } from "./useAsyncAction.js";
const noSuggestions = [];
const noSavedReplies = [];
const noAccounts = [];
/**
 * A reply box: suggestions, a textarea that grows, an emoji button, a
 * character counter, an optional ignore button and the send button. Enter
 * sends. Shift+Enter adds a line.
 */
export function ReplyComposer({ accounts = noAccounts, emoji, errorMessage, label, labels, limit = null, mention = "", onError, onIgnore, onSend, suggestions = noSuggestions, savedReplies = noSavedReplies, savedRepliesLabel = "Saved replies", }) {
    const prefix = mention === "" ? "" : `${mention} `;
    const [text, setText] = useState(prefix);
    const [chosenAccount, setAccountId] = useState(null);
    const account = accounts.find((entry) => entry.id === chosenAccount) ?? accounts[0] ?? null;
    const send = useAsyncAction(errorMessage, onError);
    const areaRef = useRef(null);
    const length = characterCount(text);
    const tooLong = limit !== null && length > limit;
    const ready = text.trim() !== "" && text.trim() !== mention && !tooLong;
    const focusEnd = (area) => {
        if (area === null || areaRef.current === area)
            return;
        areaRef.current = area;
        area.focus({ preventScroll: true });
        area.setSelectionRange(area.value.length, area.value.length);
    };
    const submit = () => {
        if (!ready || send.pending)
            return;
        void send.run(() => onSend(text.trim(), account?.id ?? null));
    };
    const keyDown = (event) => {
        if (event.key === "Enter" &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing) {
            event.preventDefault();
            submit();
        }
    };
    const insert = (emoji) => {
        const area = areaRef.current;
        const start = area?.selectionStart ?? text.length;
        const end = area?.selectionEnd ?? text.length;
        setText(text.slice(0, start) + emoji + text.slice(end));
        area?.focus();
    };
    return (_jsxs("div", { className: "od-reply", children: [suggestions.length === 0 ? null : (_jsx("fieldset", { "aria-label": labels.suggestions, className: "od-reply-suggestions", children: suggestions.map((suggestion) => (_jsx("button", { onClick: () => {
                        setText(prefix + suggestion);
                        areaRef.current?.focus();
                    }, type: "button", children: suggestion }, suggestion))) })), _jsxs("div", { className: "od-reply-field", "data-invalid": tooLong, children: [_jsx(AutoGrowTextarea, { "aria-label": label, className: "od-reply-text", disabled: send.pending, onChange: (event) => {
                            setText(event.currentTarget.value);
                        }, maxHeight: null, onKeyDown: keyDown, ref: focusEnd, rows: 2, value: text }), _jsxs("div", { className: "od-reply-foot", children: [account === null || accounts.length < 2 ? null : (_jsx(ActionMenu, { align: "start", className: "od-reply-account", disabled: send.pending, icon: _jsx(Avatar, { name: account.name, shape: "circle", src: account.avatarUrl }), items: accounts.map((entry) => ({
                                    id: entry.id,
                                    label: entry.name,
                                    icon: (_jsx(Avatar, { name: entry.name, shape: "circle", src: entry.avatarUrl })),
                                    checked: entry.id === account.id,
                                    onSelect: () => {
                                        setAccountId(entry.id);
                                        areaRef.current?.focus();
                                    },
                                })), label: `${labels.replyAs} ${account.name}` })), _jsx(EmojiPicker, { disabled: send.pending, ...(emoji === undefined ? {} : { emoji }), label: labels.emoji, onSelect: insert }), savedReplies.length === 0 ? null : (_jsx(SavedReplyPicker, { disabled: send.pending, label: savedRepliesLabel, onSelect: (reply) => {
                                    setText(prefix + reply.text);
                                    areaRef.current?.focus();
                                }, replies: savedReplies })), limit === null ? null : (_jsx(CharacterCount, { className: "od-reply-counter", limit: limit, value: length })), onIgnore === undefined ? null : (_jsx(Button, { className: "od-reply-ignore", disabled: send.pending, icon: _jsx(Icon, { name: "eye-off", size: 15 }), onClick: onIgnore, title: labels.ignore, variant: "secondary", children: _jsx("span", { className: "od-reply-ignore-label", children: labels.ignore }) })), _jsx(Button, { className: "od-reply-send", disabled: !ready, icon: _jsx(Icon, { name: "send", size: 15 }), loading: send.pending, onClick: submit, children: labels.send })] })] }), send.failure === null ? null : (_jsx(InlineAlert, { tone: "error", children: send.failure }))] }));
}
//# sourceMappingURL=ReplyComposer.js.map