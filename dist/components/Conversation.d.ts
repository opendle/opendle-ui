import { type ReactNode } from "react";
import { type ConversationLabels, type ConversationMessage } from "./conversationLabels.js";
import { type ReplyAccount, type ReplyComposerProps } from "./ReplyComposer.js";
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
    readonly onReply?: (id: string, text: string, accountId: string | null) => Promise<void>;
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
/**
 * The comments of one post, or the messages of one thread, in order. One
 * message at a time has an open reply box.
 */
export declare function Conversation({ className, emoji, errorMessage, labels, limit, mention, messages, onError, onIgnore, onLike, onPlayFrom, onReply, onReplyDraftSave, onReplyRequest, onRestore, post, replyAccounts, replyDraft, selectedId, suggestions, savedReplies, savedRepliesLabel, messageActions, videoDuration, }: ConversationProps): import("react").JSX.Element;
//# sourceMappingURL=Conversation.d.ts.map