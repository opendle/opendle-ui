import {
  useCallback,
  useId,
  useState,
  type RefObject,
  type SyntheticEvent,
} from "react";

import type { ApiTokenPermissions } from "./ApiTokenList.js";
import { Button } from "./Button.js";
import { Dialog } from "./Dialog.js";
import { TextControl } from "./FormControls.js";
import type { ApiTokenListLabels } from "./identityLabels.js";
import { InlineAlert } from "./InlineAlert.js";
import { RadioGroup } from "./RadioGroup.js";
import { SecretRevealDialog } from "./SecretRevealDialog.js";

interface CreateState {
  readonly name: string;
  readonly role?: string;
  readonly pending: boolean;
  readonly failure: string | null;
  readonly secret: string | null;
}

const initialState: CreateState = {
  name: "",
  pending: false,
  failure: null,
  secret: null,
};

export interface CreateTokenDialogProps {
  readonly open: boolean;
  readonly returnFocusRef: RefObject<HTMLElement | null>;
  readonly onClose: () => void;
  readonly onCreate: (name: string, role?: string) => Promise<string>;
  readonly permissions?: ApiTokenPermissions;
  readonly errorMessage: (error: unknown) => string;
  /**
   * Show a failure outside the component, for example in a toast. With it,
   * the component shows no failure of its own.
   */
  readonly onError?: (message: string) => void;
  readonly labels: ApiTokenListLabels;
}

/** Ask for a token name, create the token, then show its secret one time. */
export function CreateTokenDialog({
  errorMessage,
  labels,
  onClose,
  onCreate,
  onError,
  open,
  permissions,
  returnFocusRef,
}: CreateTokenDialogProps) {
  const formId = useId();
  const [state, setState] = useState(initialState);
  const { failure, name, pending, secret } = state;
  const role = state.role ?? permissions?.defaultRole;

  const close = useCallback(() => {
    setState(initialState);
    onClose();
  }, [onClose]);

  const submit = useCallback(
    async (event: SyntheticEvent<HTMLFormElement>) => {
      event.preventDefault();
      const trimmed = name.trim();
      if (trimmed === "" || pending) return;
      setState((current) => ({ ...current, pending: true, failure: null }));
      try {
        const created =
          role === undefined
            ? await onCreate(trimmed)
            : await onCreate(trimmed, role);
        setState((current) => ({
          ...current,
          pending: false,
          secret: created,
        }));
      } catch (error) {
        const message = errorMessage(error);
        onError?.(message);
        setState((current) => ({
          ...current,
          pending: false,
          failure: onError === undefined ? message : null,
        }));
      }
    },
    [errorMessage, name, onCreate, onError, pending, role],
  );

  if (open && secret !== null) {
    return (
      <SecretRevealDialog
        copiedLabel={labels.copied}
        copyLabel={labels.copy}
        doneLabel={labels.done}
        onClose={close}
        returnFocusRef={returnFocusRef}
        secret={secret}
        secretLabel={labels.secret}
        title={labels.createdTitle}
      />
    );
  }

  return (
    <Dialog
      actions={
        <>
          <Button disabled={pending} onClick={close} variant="secondary">
            {labels.cancel}
          </Button>
          <Button
            disabled={name.trim() === ""}
            loading={pending}
            form={formId}
            type="submit"
          >
            {labels.submit}
          </Button>
        </>
      }
      className="od-token-dialog"
      closeDisabled={pending}
      closeLabel={labels.close}
      onClose={close}
      open={open}
      returnFocusRef={returnFocusRef}
      size="narrow"
      title={labels.createTitle}
    >
      <form
        className="od-token-form"
        id={formId}
        onSubmit={(event) => void submit(event)}
      >
        <TextControl
          autoComplete="off"
          data-dialog-initial-focus="true"
          label={labels.name}
          maxLength={100}
          readOnly={pending}
          onChange={(event) => {
            const next = event.currentTarget.value;
            setState((current) => ({ ...current, name: next }));
          }}
          value={name}
        />
        {permissions === undefined || role === undefined ? null : (
          <RadioGroup
            disabled={pending}
            label={labels.role ?? "Role"}
            onChange={(value) => {
              setState((current) => ({ ...current, role: value }));
            }}
            options={permissions.roles.filter((option) => !option.disabled)}
            value={role}
          />
        )}
      </form>
      {failure === null ? null : (
        <InlineAlert tone="error">{failure}</InlineAlert>
      )}
    </Dialog>
  );
}
