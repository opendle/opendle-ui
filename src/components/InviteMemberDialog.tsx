import { useId, useState, type SyntheticEvent } from "react";

import { Button } from "./Button.js";
import { classes } from "./classes.js";
import { Dialog } from "./Dialog.js";
import { TextControl } from "./FormControls.js";
import {
  inviteMemberDialogLabels,
  type InviteMemberDialogLabels,
} from "./memberLabels.js";
import { RadioGroup, type RadioGroupOption } from "./RadioGroup.js";
import { SecretRevealDialog } from "./SecretRevealDialog.js";

interface InviteState {
  readonly email: string;
  readonly role: string;
  readonly pending: boolean;
  readonly error: string | null;
  readonly link: string | null;
}

export interface InviteMemberDialogProps {
  readonly open: boolean;
  readonly title: string;
  readonly roles: readonly RadioGroupOption[];
  readonly defaultRole: string;
  /**
   * Create or send the invitation. Return a copyable link to show it once
   * before closing, or return void/null to close immediately.
   */
  readonly onInvite: (
    email: string,
    role: string,
  ) => Promise<string | null> | Promise<void>;
  readonly onClose: () => void;
  readonly errorMessage: (error: unknown) => string;
  readonly labels?: Partial<InviteMemberDialogLabels>;
  readonly className?: string;
}

function initialState(defaultRole: string): InviteState {
  return {
    email: "",
    role: defaultRole,
    pending: false,
    error: null,
    link: null,
  };
}

/** Invite a member by email address and role, optionally revealing a one-time link. */
export function InviteMemberDialog({
  className,
  defaultRole,
  errorMessage,
  labels: partialLabels,
  onClose,
  onInvite,
  open,
  roles,
  title,
}: InviteMemberDialogProps) {
  const labels = { ...inviteMemberDialogLabels, ...partialLabels };
  const formId = useId();
  const [state, setState] = useState<InviteState>(() =>
    initialState(defaultRole),
  );
  const { email, error, link, pending, role } = state;

  const address = email.trim();

  function resetAndClose() {
    if (pending) return;
    setState(initialState(defaultRole));
    onClose();
  }

  async function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || address === "") return;
    setState((current) => ({ ...current, pending: true, error: null }));
    try {
      const created = await onInvite(address, role);
      if (typeof created === "string" && created !== "") {
        setState((current) => ({ ...current, pending: false, link: created }));
      } else {
        setState(initialState(defaultRole));
        onClose();
      }
    } catch (failure) {
      setState((current) => ({
        ...current,
        pending: false,
        error: errorMessage(failure),
      }));
    }
  }

  if (open && link !== null) {
    return (
      <SecretRevealDialog
        copiedLabel={labels.copied}
        copyLabel={labels.copy}
        description={labels.createdDescription}
        doneLabel={labels.done}
        onClose={resetAndClose}
        secret={link}
        secretLabel={labels.linkLabel}
        title={labels.createdTitle}
      />
    );
  }

  return (
    <Dialog
      actions={
        <>
          <Button
            disabled={pending}
            onClick={resetAndClose}
            variant="secondary"
          >
            {labels.cancel}
          </Button>
          <Button
            disabled={address === ""}
            form={formId}
            loading={pending}
            type="submit"
          >
            {labels.submit}
          </Button>
        </>
      }
      appearance="form"
      className={classes("od-invite-dialog", className)}
      closeDisabled={pending}
      closeLabel={labels.close}
      onClose={resetAndClose}
      open={open}
      size="narrow"
      title={title}
    >
      <form
        className="od-invite-form"
        id={formId}
        noValidate
        onSubmit={(event) => {
          void submit(event);
        }}
      >
        <TextControl
          autoCapitalize="none"
          autoComplete="off"
          data-dialog-initial-focus="true"
          {...(error === null ? {} : { error })}
          label={labels.email}
          maxLength={254}
          onChange={(event) => {
            const next = event.currentTarget.value;
            setState((current) => ({ ...current, email: next, error: null }));
          }}
          readOnly={pending}
          spellCheck={false}
          type="email"
          value={email}
        />
        <RadioGroup
          disabled={pending}
          label={labels.role}
          onChange={(next) => {
            setState((current) => ({ ...current, role: next }));
          }}
          options={roles}
          value={role}
        />
      </form>
    </Dialog>
  );
}
