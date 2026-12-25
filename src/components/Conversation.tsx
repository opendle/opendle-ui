import {
  useCallback,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import { Avatar } from "./Avatar.js";
import { classes } from "./classes.js";
import {
  conversationLabels,
  type ConversationLabels,
  type ConversationMessage,
} from "./conversationLabels.js";
import { Icon } from "./Icon.js";
import { textTimes } from "./textTimes.js";
import {
  ReplyComposer,
  type ReplyAccount,
  type ReplyComposerProps,
} from "./ReplyComposer.js";

export interface ConversationProps {
  readonly messages: readonly ConversationMessage[];
  /** The message that the view opens at, with its reply box open. */
  readonly selectedId?: string | null;
  /** The post that the comments are under. */
  readonly post?: ReactNode;
  /** The text that a reply starts with on this network. */
  readonly mention?: (message: ConversationMessage) => string;
  readonly limit?: number | null;
  /** The suggestions for a reply to the selected message. */
  readonly suggestions?: readonly string[];
  readonly savedReplies?: ReplyComposerProps["savedReplies"];
  readonly savedRepliesLabel?: string;
  /** The emoji that come first in the emoji picker of a reply. */
  readonly emoji?: readonly string[];
  readonly messageActions?: (message: ConversationMessage) => ReactNode;
  /** The accounts that can send a reply. The first one is the default. */
  readonly replyAccounts?: readonly ReplyAccount[];
  /** Saved draft text for a message's reply box, if any. */
  readonly replyDraft?: (id: string) => string;
  /**
   * Called with the current draft text when a reply box loses focus or closes
   * before sending, or `""` when empty or mention-only.
   */
  readonly onReplyDraftSave?: (id: string, text: string) => void;
  /**
   * Without it, the messages have no reply box. `accountId` is the selected
   * reply account, or `null` without `replyAccounts`.
   */
  readonly onReply?: (
    id: string,
    text: string,
    accountId: string | null,
  ) => Promise<void>;
  /** With it, the reply link calls the host and no reply box opens. */
  readonly onReplyRequest?: (id: string) => void;
  readonly onLike?: (id: string, liked: boolean) => void;
  readonly onIgnore?: (id: string) => void;
  readonly onRestore?: (id: string) => void;
  /**
   * With it, each time in a message, for example `0:42`, is a button that
   * plays the video of the post from that second.
   */
  readonly onPlayFrom?: (seconds: number) => void;
  /** The seconds of the video. A later time is not a button. */
  readonly videoDuration?: number | null;
  readonly errorMessage?: (error: unknown) => string | null;
  /**
   * Show a failure outside the component, for example in a toast. With it,
   * the component shows no failure of its own.
   */
  readonly onError?: (message: string) => void;
  readonly labels?: ConversationLabels;
  readonly className?: string;
}

const countFormat = new Intl.NumberFormat(undefined, { notation: "compact" });
const noError = () => null;
const noSuggestions: readonly string[] = [];

function draftProps(
  id: string,
  replyDraft: ConversationProps["replyDraft"],
  onReplyDraftSave: ConversationProps["onReplyDraftSave"],
): Pick<ReplyComposerProps, "initialText" | "onDraftSave"> {
  const initialText = replyDraft?.(id) ?? "";
  return {
    ...(initialText === "" ? {} : { initialText }),
    ...(onReplyDraftSave === undefined
      ? {}
      : {
          onDraftSave: (text: string) => {
            onReplyDraftSave(id, text);
          },
        }),
  };
}

interface MessageTextProps {
  readonly text: string;
  readonly duration: number | null;
  readonly label: string;
  readonly onPlayFrom: ConversationProps["onPlayFrom"];
}

/** The text of a message, with a button for each time in the video. */
function MessageText({ duration, label, onPlayFrom, text }: MessageTextProps) {
  if (onPlayFrom === undefined) return text;
  return textTimes(text, duration).map(({ seconds, start, text: part }) =>
    seconds === undefined ? (
      part
    ) : (
      <button
        aria-label={`${label} ${part}`}
        className="od-message-time"
        key={start}
        onClick={() => {
          onPlayFrom(seconds);
        }}
        title={`${label} ${part}`}
        type="button"
      >
        {part}
      </button>
    ),
  );
}

/**
 * The comments of one post, or the messages of one thread, in order. One
 * message at a time has an open reply box.
 */
export function Conversation({
  className,
  emoji,
  errorMessage = noError,
  labels = conversationLabels,
  limit = null,
  mention,
  messages,
  onError,
  onIgnore,
  onLike,
  onPlayFrom,
  onReply,
  onReplyDraftSave,
  onReplyRequest,
  onRestore,
  post,
  replyAccounts,
  replyDraft,
  selectedId = null,
  suggestions = noSuggestions,
  savedReplies,
  savedRepliesLabel,
  messageActions,
  videoDuration = null,
}: ConversationProps) {
  // Until the user opens or closes a reply box, the selected message has it.
  const [chosenId, setOpenId] = useState<string | null | undefined>(undefined);
  const openId = chosenId === undefined ? selectedId : chosenId;
  // Show the selected message when the view opens. A scrolling container
  // centres it; the page scrolls only as far as necessary.
  const reveal = useCallback((row: HTMLLIElement | null) => {
    if (row === null) return;
    let box = row.parentElement;
    while (box !== null && box !== document.body) {
      const { overflowY } = getComputedStyle(box);
      if (
        (overflowY === "auto" || overflowY === "scroll") &&
        box.scrollHeight > box.clientHeight
      ) {
        const offset =
          row.getBoundingClientRect().top - box.getBoundingClientRect().top;
        box.scrollTop += offset - (box.clientHeight - row.offsetHeight) / 2;
        return;
      }
      box = box.parentElement;
    }
    row.scrollIntoView({ block: "nearest" });
  }, []);

  return (
    <div className={classes("od-conversation", className)}>
      {post}
      <ol className="od-conversation-thread">
        {messages.map((message) => {
          const canReply = message.canReply && !message.own;
          // A message with a reply box has its ignore button in that box.
          const hasBox = onReply !== undefined && canReply;
          const open = openId === message.id && hasBox;
          const translation = message.translation ?? null;
          return (
            <li
              className="od-message"
              data-own={message.own}
              data-selected={message.id === selectedId}
              data-state={message.state}
              key={message.id}
              ref={message.id === selectedId ? reveal : undefined}
              style={
                {
                  "--od-message-depth": Math.min(message.depth, 3),
                } as CSSProperties
              }
            >
              <Avatar name={message.authorName} src={message.avatarUrl} />
              <div className="od-message-body">
                <div className="od-message-head">
                  <strong>
                    {message.authorUrl == null ? (
                      message.authorName
                    ) : (
                      <a
                        className="od-message-author"
                        href={message.authorUrl}
                        rel="noreferrer"
                        target="_blank"
                      >
                        {message.authorName}
                      </a>
                    )}
                  </strong>
                  {message.authorHandle === "" ? null : (
                    <span className="od-message-handle">
                      {message.authorHandle}
                    </span>
                  )}
                  <time dateTime={message.createdAt}>{message.when}</time>
                  {message.url == null ? null : (
                    <a
                      aria-label={labels.open}
                      className="od-message-link"
                      href={message.url}
                      rel="noreferrer"
                      target="_blank"
                      title={labels.open}
                    >
                      <Icon name="external-link" size={14} />
                    </a>
                  )}
                </div>
                <p className="od-message-text">
                  <MessageText
                    duration={videoDuration}
                    label={labels.playFrom}
                    onPlayFrom={onPlayFrom}
                    text={message.text}
                  />
                </p>
                {translation === null ? null : (
                  <p
                    className="od-message-translation"
                    lang={translation.language}
                  >
                    <MessageText
                      duration={videoDuration}
                      label={labels.playFrom}
                      onPlayFrom={onPlayFrom}
                      text={translation.text}
                    />
                  </p>
                )}
                {message.own ? null : (
                  <div className="od-message-actions">
                    {messageActions?.(message)}
                    {message.canLike && onLike !== undefined ? (
                      <button
                        aria-label={
                          message.likeCount === null || message.likeCount === 0
                            ? labels.like
                            : `${labels.like}, ${countFormat.format(message.likeCount)}`
                        }
                        aria-pressed={message.liked}
                        className="od-message-action"
                        onClick={() => {
                          onLike(message.id, !message.liked);
                        }}
                        title={labels.like}
                        type="button"
                      >
                        <Icon name="heart" size={15} />
                        {message.likeCount === null ||
                        message.likeCount === 0 ? null : (
                          <span>{countFormat.format(message.likeCount)}</span>
                        )}
                      </button>
                    ) : message.likeCount === null ||
                      message.likeCount === 0 ? null : (
                      <span className="od-message-action" data-static="true">
                        <Icon name="heart" size={15} />
                        <span>{countFormat.format(message.likeCount)}</span>
                      </span>
                    )}
                    {canReply &&
                    (onReply !== undefined || onReplyRequest !== undefined) ? (
                      <button
                        aria-expanded={
                          onReplyRequest === undefined ? open : undefined
                        }
                        className="od-message-action"
                        onClick={() => {
                          if (onReplyRequest === undefined) {
                            setOpenId(open ? null : message.id);
                          } else {
                            onReplyRequest(message.id);
                          }
                        }}
                        type="button"
                      >
                        <Icon name="reply" size={15} />
                        <span>{labels.reply}</span>
                      </button>
                    ) : null}
                    {message.state === "ignored" ? (
                      onRestore === undefined ? null : (
                        <button
                          aria-label={labels.restore}
                          className="od-message-action"
                          onClick={() => {
                            onRestore(message.id);
                          }}
                          title={labels.restore}
                          type="button"
                        >
                          <Icon name="eye" size={15} />
                        </button>
                      )
                    ) : onIgnore === undefined || hasBox ? null : (
                      <button
                        aria-label={labels.ignore}
                        className="od-message-action"
                        onClick={() => {
                          onIgnore(message.id);
                        }}
                        title={labels.ignore}
                        type="button"
                      >
                        <Icon name="eye-off" size={15} />
                      </button>
                    )}
                  </div>
                )}
                {open ? (
                  <ReplyComposer
                    key={message.id}
                    {...(replyAccounts === undefined
                      ? {}
                      : { accounts: replyAccounts })}
                    {...(emoji === undefined ? {} : { emoji })}
                    errorMessage={errorMessage}
                    {...(onError === undefined ? {} : { onError })}
                    {...draftProps(message.id, replyDraft, onReplyDraftSave)}
                    label={`${labels.replyTo} ${message.authorName}`}
                    labels={labels}
                    limit={limit}
                    mention={mention?.(message) ?? ""}
                    onSend={async (text, accountId) => {
                      await onReply(message.id, text, accountId);
                      setOpenId(null);
                    }}
                    {...(onIgnore === undefined || message.state !== "new"
                      ? {}
                      : {
                          onIgnore: () => {
                            onIgnore(message.id);
                            setOpenId(null);
                          },
                        })}
                    suggestions={message.id === selectedId ? suggestions : []}
                    {...(savedReplies === undefined ? {} : { savedReplies })}
                    {...(savedRepliesLabel === undefined
                      ? {}
                      : { savedRepliesLabel })}
                  />
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
