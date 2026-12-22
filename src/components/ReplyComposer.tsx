import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { ActionMenu } from "./ActionMenu.js";
import { AutoGrowTextarea } from "./AutoGrowTextarea.js";
import { Avatar } from "./Avatar.js";
import { Button } from "./Button.js";
import { CharacterCount } from "./CharacterCount.js";
import { characterCount } from "./characterLength.js";
import type { ConversationLabels } from "./conversationLabels.js";
import { EmojiPicker } from "./EmojiPicker.js";
import { Icon } from "./Icon.js";
import { InlineAlert } from "./InlineAlert.js";
import { SavedReplyPicker } from "./SavedReplyPicker.js";
import { useAsyncAction } from "./useAsyncAction.js";

/** An account that can send a reply. */
export interface ReplyAccount {
  readonly id: string;
  readonly name: string;
  readonly avatarUrl: string | null;
}

export interface ReplyComposerProps {
  /** The accessible name of the textarea. */
  readonly label: string;
  /** The text that the reply starts with, for example the `@` mention. */
  readonly mention?: string;
  /** Restored draft text. When non-empty, replaces the default mention prefix. */
  readonly initialText?: string;
  /** The character limit of the network, or `null` for none. */
  readonly limit?: number | null;
  readonly suggestions?: readonly string[];
  readonly savedReplies?: readonly {
    readonly id: string;
    readonly name: string;
    readonly text: string;
  }[];
  readonly savedRepliesLabel?: string;
  /** The emoji that come first in the emoji picker. */
  readonly emoji?: readonly string[];
  /**
   * The accounts that can send the reply. With two or more, a menu in the
   * box selects one. The first account is the default.
   */
  readonly accounts?: readonly ReplyAccount[];
  /**
   * Send the text from the selected account, or from `null` without
   * accounts. A rejection keeps the text and shows the message.
   */
  readonly onSend: (text: string, accountId: string | null) => Promise<void>;
  /** With it, a button next to the send button ignores the message. */
  readonly onIgnore?: () => void;
  /**
   * Called with the current draft text when the textarea loses focus or the
   * composer closes before sending, or `""` when empty or mention-only.
   */
  readonly onDraftSave?: (text: string) => void;
  readonly errorMessage: (error: unknown) => string | null;
  /**
   * Show a failure outside the component, for example in a toast. With it,
   * the component shows no failure of its own.
   */
  readonly onError?: (message: string) => void;
  readonly labels: ConversationLabels;
}

const noSuggestions: readonly string[] = [];
const noSavedReplies: NonNullable<ReplyComposerProps["savedReplies"]> = [];
const noAccounts: readonly ReplyAccount[] = [];

interface DraftState {
  text: string;
  saved: string;
  settled: boolean;
  mention: string;
  save: ((text: string) => void) | undefined;
}

function draftText(value: string, mention: string): string {
  const trimmed = value.trim();
  return trimmed === "" || trimmed === mention ? "" : value;
}

function flushComposerDraft(state: DraftState): void {
  if (state.save === undefined || state.settled) return;
  const next = draftText(state.text, state.mention);
  if (next === state.saved) return;
  state.saved = next;
  state.save(next);
}

function useReplyDraft(
  initialText: string,
  mention: string,
  onDraftSave: ((text: string) => void) | undefined,
) {
  const prefix = mention === "" ? "" : `${mention} `;
  const initialDraft = draftText(initialText, mention);
  const initialValue = initialDraft === "" ? prefix : initialDraft;
  const [text, setText] = useState(initialValue);
  const draftRef = useRef<DraftState>({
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
    changeText: (next: string) => {
      draftRef.current.text = next;
      setText(next);
    },
    flush: () => {
      flushComposerDraft(draftRef.current);
    },
    setSettled: (value: boolean) => {
      draftRef.current.settled = value;
    },
  };
}

/**
 * A reply box: suggestions, a textarea that grows, an emoji button, a
 * character counter, an optional ignore button and the send button. Enter
 * sends. Shift+Enter adds a line.
 */
export function ReplyComposer({
  accounts = noAccounts,
  emoji,
  errorMessage,
  initialText = "",
  label,
  labels,
  limit = null,
  mention = "",
  onDraftSave,
  onError,
  onIgnore,
  onSend,
  suggestions = noSuggestions,
  savedReplies = noSavedReplies,
  savedRepliesLabel = "Saved replies",
}: ReplyComposerProps) {
  const draft = useReplyDraft(initialText, mention, onDraftSave);
  const { changeText, prefix, text } = draft;
  const [chosenAccount, setAccountId] = useState<string | null>(null);
  const account =
    accounts.find((entry) => entry.id === chosenAccount) ?? accounts[0] ?? null;
  const send = useAsyncAction(errorMessage, onError);
  const areaRef = useRef<HTMLTextAreaElement | null>(null);
  const length = characterCount(text);
  const tooLong = limit !== null && length > limit;
  const ready = text.trim() !== "" && text.trim() !== mention && !tooLong;

  const focusEnd = (area: HTMLTextAreaElement | null) => {
    if (area === null || areaRef.current === area) return;
    areaRef.current = area;
    area.focus({ preventScroll: true });
    area.setSelectionRange(area.value.length, area.value.length);
  };

  const submit = () => {
    if (!ready || send.pending) return;
    void send.run(async () => {
      draft.setSettled(true);
      try {
        await onSend(text.trim(), account?.id ?? null);
      } catch (error) {
        draft.setSettled(false);
        throw error;
      }
    });
  };

  const keyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      submit();
    }
  };

  const insert = (emoji: string) => {
    const area = areaRef.current;
    const start = area?.selectionStart ?? text.length;
    const end = area?.selectionEnd ?? text.length;
    changeText(text.slice(0, start) + emoji + text.slice(end));
    area?.focus();
  };

  return (
    <div className="od-reply">
      {suggestions.length === 0 ? null : (
        <fieldset
          aria-label={labels.suggestions}
          className="od-reply-suggestions"
        >
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              onClick={() => {
                changeText(prefix + suggestion);
                areaRef.current?.focus();
              }}
              type="button"
            >
              {suggestion}
            </button>
          ))}
        </fieldset>
      )}
      <div className="od-reply-field" data-invalid={tooLong}>
        <AutoGrowTextarea
          aria-label={label}
          className="od-reply-text"
          disabled={send.pending}
          onBlur={draft.flush}
          onChange={(event) => {
            changeText(event.currentTarget.value);
          }}
          maxHeight={null}
          onKeyDown={keyDown}
          ref={focusEnd}
          rows={2}
          value={text}
        />
        <div className="od-reply-foot">
          {account === null || accounts.length < 2 ? null : (
            <ActionMenu
              align="start"
              className="od-reply-account"
              disabled={send.pending}
              icon={
                <Avatar
                  name={account.name}
                  shape="circle"
                  src={account.avatarUrl}
                />
              }
              items={accounts.map((entry) => ({
                id: entry.id,
                label: entry.name,
                icon: (
                  <Avatar
                    name={entry.name}
                    shape="circle"
                    src={entry.avatarUrl}
                  />
                ),
                checked: entry.id === account.id,
                onSelect: () => {
                  setAccountId(entry.id);
                  areaRef.current?.focus();
                },
              }))}
              label={`${labels.replyAs} ${account.name}`}
            />
          )}
          <EmojiPicker
            disabled={send.pending}
            {...(emoji === undefined ? {} : { emoji })}
            label={labels.emoji}
            onSelect={insert}
          />
          {savedReplies.length === 0 ? null : (
            <SavedReplyPicker
              disabled={send.pending}
              label={savedRepliesLabel}
              onSelect={(reply) => {
                changeText(prefix + reply.text);
                areaRef.current?.focus();
              }}
              replies={savedReplies}
            />
          )}
          {limit === null ? null : (
            <CharacterCount
              className="od-reply-counter"
              limit={limit}
              value={length}
            />
          )}
          {onIgnore === undefined ? null : (
            <Button
              className="od-reply-ignore"
              disabled={send.pending}
              icon={<Icon name="eye-off" size={15} />}
              onClick={() => {
                draft.setSettled(true);
                onIgnore();
              }}
              title={labels.ignore}
              variant="secondary"
            >
              <span className="od-reply-ignore-label">{labels.ignore}</span>
            </Button>
          )}
          <Button
            className="od-reply-send"
            disabled={!ready}
            icon={<Icon name="send" size={15} />}
            loading={send.pending}
            onClick={submit}
          >
            {labels.send}
          </Button>
        </div>
      </div>
      {send.failure === null ? null : (
        <InlineAlert tone="error">{send.failure}</InlineAlert>
      )}
    </div>
  );
}
