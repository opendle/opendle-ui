import type { ReactNode } from "react";
import { type AuthorizationConsentLabels } from "./agentLabels.js";
export interface AuthorizationConsentProps {
    /** The name that the client gave. It shows as text and as an initial. */
    readonly clientName: string;
    /** The mark of the product that gives the access. */
    readonly hostMark: ReactNode;
    readonly title: ReactNode;
    /** The host of the address where the browser goes after the answer. */
    readonly redirectHost: string;
    /** The choices of the access, for example the scope and the role. */
    readonly children?: ReactNode;
    readonly onApprove: () => void;
    readonly onDeny: () => void;
    readonly pending?: "approve" | "deny" | null;
    readonly approveDisabled?: boolean;
    /** A failure below the buttons. */
    readonly feedback?: ReactNode;
    /** For example the signed-in account. */
    readonly footer?: ReactNode;
    readonly labels?: Partial<AuthorizationConsentLabels>;
    readonly className?: string;
}
/**
 * The OAuth consent of a client: the client and the product marks, the
 * return address, the access choices, then Approve and Deny.
 */
export declare function AuthorizationConsent({ approveDisabled, children, className, clientName, feedback, footer, hostMark, labels: labelChanges, onApprove, onDeny, pending, redirectHost, title, }: AuthorizationConsentProps): import("react").JSX.Element;
//# sourceMappingURL=AuthorizationConsent.d.ts.map