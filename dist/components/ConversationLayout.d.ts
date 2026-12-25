import type { ReactNode } from "react";
export interface ConversationLayoutProps {
    /** A `ConversationPost`, or `null` for messages without a post. */
    readonly post: ReactNode;
    /** The `Conversation` and other content about its messages. */
    readonly children: ReactNode;
    readonly className?: string;
}
/**
 * A post and its messages. In a wide scroll area with the container name
 * `od-conversation-pane`, the post stays in view next to the messages.
 * Elsewhere, it is above them.
 */
export declare function ConversationLayout({ children, className, post, }: ConversationLayoutProps): import("react").JSX.Element;
//# sourceMappingURL=ConversationLayout.d.ts.map