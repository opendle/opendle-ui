import { useId, type RefObject } from "react";

import { Button } from "./Button.js";
import { Dialog } from "./Dialog.js";
import { Icon } from "./Icon.js";
import { InlineAlert } from "./InlineAlert.js";
import { secretCopyError, useSecretCopy } from "./useSecretCopy.js";

export interface SecretRevealDialogProps {
  readonly title: string;
  readonly secret: string;
  readonly secretLabel: string;
  readonly description?: string;
  readonly copyLabel?: string;
  readonly copiedLabel?: string;
  readonly doneLabel?: string;
  readonly onClose: () => void;
  readonly returnFocusRef?: RefObject<HTMLElement | null>;
}

/** Mount the dialog when a credential is ready. Clear the credential on close. */
export function SecretRevealDialog(props: SecretRevealDialogProps) {
  return <SecretRevealDialogContent key={props.secret} {...props} />;
}

function SecretRevealDialogContent({
  title,
  secret,
  secretLabel,
  description = "Copy and save this value now. It is shown only once.",
  copyLabel = "Copy",
  copiedLabel = "Copied",
  doneLabel = "I saved it",
  onClose,
  returnFocusRef,
}: SecretRevealDialogProps) {
  const labelId = useId();
  const { copy, copyStatus } = useSecretCopy(secret);
  const copied = copyStatus === "copied";

  return (
    <Dialog
      actions={
        <>
          <Button
            data-dialog-initial-focus="true"
            icon={<Icon name={copied ? "check" : "copy"} size={16} />}
            onClick={() => void copy()}
            variant="secondary"
          >
            {copied ? copiedLabel : copyLabel}
          </Button>
          <Button onClick={onClose}>{doneLabel}</Button>
        </>
      }
      appearance="form"
      className="od-secret-reveal-dialog"
      closeDisabled
      description={description}
      onClose={onClose}
      open
      {...(returnFocusRef === undefined ? {} : { returnFocusRef })}
      showCloseButton={false}
      size="narrow"
      title={title}
    >
      <figure
        aria-labelledby={labelId}
        className="od-secret-reveal-dialog-value"
      >
        <figcaption className="od-secret-reveal-dialog-label" id={labelId}>
          {secretLabel}
        </figcaption>
        <div className="od-secret-value">
          <code>{secret}</code>
        </div>
      </figure>
      <span aria-live="polite" className="od-visually-hidden">
        {copied ? copiedLabel : ""}
      </span>
      {copyStatus === "failed" ? (
        <InlineAlert tone="error">{secretCopyError}</InlineAlert>
      ) : null}
    </Dialog>
  );
}
