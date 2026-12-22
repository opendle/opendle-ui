import type { ConversationLabels } from "./conversationLabels.js";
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
/**
 * A reply box: suggestions, a textarea that grows, an emoji button, a
 * character counter, an optional ignore button and the send button. Enter
 * sends. Shift+Enter adds a line.
 */
export declare function ReplyComposer({ accounts, emoji, errorMessage, initialText, label, labels, limit, mention, onDraftSave, onError, onIgnore, onSend, suggestions, savedReplies, savedRepliesLabel, }: ReplyComposerProps): import("react").JSX.Element;
//# sourceMappingURL=ReplyComposer.d.ts.map