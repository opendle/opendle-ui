import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { classes } from "./classes.js";
/**
 * A post and its messages. In a wide scroll area with the container name
 * `od-conversation-pane`, the post stays in view next to the messages.
 * Elsewhere, it is above them.
 */
export function ConversationLayout({ children, className, post, }) {
    return (_jsxs("div", { className: classes("od-conversation-layout", className), children: [post, _jsx("div", { className: "od-conversation-messages", children: children })] }));
}
//# sourceMappingURL=ConversationLayout.js.map