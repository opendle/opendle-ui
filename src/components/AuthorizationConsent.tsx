import type { ReactNode } from "react";

import {
  authorizationConsentLabels,
  type AuthorizationConsentLabels,
} from "./agentLabels.js";
import { Avatar } from "./Avatar.js";
import { Button } from "./Button.js";
import { classes } from "./classes.js";
import { SessionCard } from "./SessionPage.js";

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
export function AuthorizationConsent({
  approveDisabled = false,
  children,
  className,
  clientName,
  feedback,
  footer,
  hostMark,
  labels: labelChanges,
  onApprove,
  onDeny,
  pending = null,
  redirectHost,
  title,
}: AuthorizationConsentProps) {
  const labels = { ...authorizationConsentLabels, ...labelChanges };
  return (
    <SessionCard
      actions={
        <>
          <Button
            disabled={approveDisabled || pending === "deny"}
            loading={pending === "approve"}
            onClick={onApprove}
          >
            {labels.approve}
          </Button>
          <Button
            disabled={pending === "approve"}
            loading={pending === "deny"}
            onClick={onDeny}
            variant="secondary"
          >
            {labels.deny}
          </Button>
        </>
      }
      className={classes("od-consent", className)}
      description={
        <>
          <p className="od-consent-return">
            {labels.returnsTo} <strong>{redirectHost}</strong>
          </p>
          {children === undefined ? null : (
            <div className="od-consent-choices">{children}</div>
          )}
        </>
      }
      feedback={feedback}
      footer={footer}
      icon={
        <span className="od-consent-marks">
          <Avatar name={clientName} />
          <span aria-hidden="true" className="od-consent-link" />
          <span className="od-consent-host">{hostMark}</span>
        </span>
      }
      title={title}
    />
  );
}
