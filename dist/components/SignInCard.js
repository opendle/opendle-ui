import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo } from "react";
import { Button } from "./Button.js";
import { SessionCard } from "./SessionPage.js";
import { useSessionAction } from "./useSessionAction.js";
/** One sign-in action with shared pending, failure, and retry behavior. */
export function SignInCard({ actionIcon, actionLabel, otherActions, pendingLabel, onSignIn, errorMessage, ...props }) {
    const { feedback, pending, run } = useSessionAction(onSignIn, errorMessage);
    const actions = useMemo(() => (_jsxs(_Fragment, { children: [_jsx(Button, { icon: actionIcon, loading: pending, onClick: () => void run(), children: pending ? pendingLabel : actionLabel }), otherActions] })), [pending, pendingLabel, actionIcon, actionLabel, otherActions, run]);
    return _jsx(SessionCard, { ...props, actions: actions, feedback: feedback });
}
//# sourceMappingURL=SignInCard.js.map