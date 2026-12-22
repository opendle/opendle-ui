import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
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
function draftText(value, mention) {
    const trimmed = value.trim();
    return trimmed === "" || trimmed === mention ? "" : value;
}
function flushComposerDraft(state) {
    if (state.save === undefined || state.settled)
        return;
    const next = draftText(state.text, state.mention);
    if (next === state.saved)
        return;
    state.saved = next;
    state.save(next);
}
function useReplyDraft(initialText, mention, onDraftSave) {
    const prefix = mention === "" ? "" : `${mention} `;
    const initialDraft = draftText(initialText, mention);
    const initialValue = initialDraft === "" ? prefix : initialDraft;
    const [text, setText] = useState(initialValue);
    const draftRef = useRef({
        text: initialValue,
        saved: initialDraft,
        settled: false,
        mention,
        save: onDraftSave,
    });
    useEffect(() => {
        draftRef.current.mention = mention;
        draftRef.current.save = onDraftSave;
    }, [mention, onDraftSave]);
    useEffect(() => {
        const flush = () => {
            flushComposerDraft(draftRef.current);
        };
        window.addEventListener("pagehide", flush);
        return () => {
            window.removeEventListener("pagehide", flush);
            flush();
        };
    }, []);
    return {
        prefix,
        text,
        changeText: (next) => {
            draftRef.current.text = next;
            setText(next);
        },
        flush: () => {
            flushComposerDraft(draftRef.current);
        },
        setSettled: (value) => {
            draftRef.current.settled = value;
        },
    };
}
/**
 * A reply box: suggestions, a textarea that grows, an emoji button, a
 * character counter, an optional ignore button and the send button. Enter
 * sends. Shift+Enter adds a line.
 */
export function ReplyComposer({ accounts = noAccounts, emoji, errorMessage, initialText = "", label, labels, limit = null, mention = "", onDraftSave, onError, onIgnore, onSend, suggestions = noSuggestions, savedReplies = noSavedReplies, savedRepliesLabel = "Saved replies", }) {
    const draft = useReplyDraft(initialText, mention, onDraftSave);
    const { changeText, prefix, text } = draft;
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
        void send.run(async () => {
            draft.setSettled(true);
            try {
                await onSend(text.trim(), account?.id ?? null);
            }
            catch (error) {
                draft.setSettled(false);
                throw error;
            }
        });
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
        changeText(text.slice(0, start) + emoji + text.slice(end));
        area?.focus();
    };
    return (_jsxs("div", { className: "od-reply", children: [suggestions.length === 0 ? null : (_jsx("fieldset", { "aria-label": labels.suggestions, className: "od-reply-suggestions", children: suggestions.map((suggestion) => (_jsx("button", { onClick: () => {
                        changeText(prefix + suggestion);
                        areaRef.current?.focus();
                    }, type: "button", children: suggestion }, suggestion))) })), _jsxs("div", { className: "od-reply-field", "data-invalid": tooLong, children: [_jsx(AutoGrowTextarea, { "aria-label": label, className: "od-reply-text", disabled: send.pending, onBlur: draft.flush, onChange: (event) => {
                            changeText(event.currentTarget.value);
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
                                    changeText(prefix + reply.text);
                                    areaRef.current?.focus();
                                }, replies: savedReplies })), limit === null ? null : (_jsx(CharacterCount, { className: "od-reply-counter", limit: limit, value: length })), onIgnore === undefined ? null : (_jsx(Button, { className: "od-reply-ignore", disabled: send.pending, icon: _jsx(Icon, { name: "eye-off", size: 15 }), onClick: () => {
                                    draft.setSettled(true);
                                    onIgnore();
                                }, title: labels.ignore, variant: "secondary", children: _jsx("span", { className: "od-reply-ignore-label", children: labels.ignore }) })), _jsx(Button, { className: "od-reply-send", disabled: !ready, icon: _jsx(Icon, { name: "send", size: 15 }), loading: send.pending, onClick: submit, children: labels.send })] })] }), send.failure === null ? null : (_jsx(InlineAlert, { tone: "error", children: send.failure }))] }));
}
//# sourceMappingURL=ReplyComposer.js.map