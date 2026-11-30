import {
  useCallback,
  useId,
  useMemo,
  useState,
  type RefObject,
  type SyntheticEvent,
} from "react";

import type { ApiTokenPermissions } from "./ApiTokenList.js";
import { tokenChoices, type ApiTokenChoice } from "./apiTokenChoices.js";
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
  /** The values that the user chose, by choice ID. */
  readonly values: Readonly<Record<string, string>>;
  readonly pending: boolean;
  readonly failure: string | null;
  readonly secret: string | null;
}

const initialState: CreateState = {
  name: "",
  values: {},
  pending: false,
  failure: null,
  secret: null,
};

export interface CreateTokenDialogProps {
  readonly open: boolean;
  readonly returnFocusRef: RefObject<HTMLElement | null>;
  readonly onClose: () => void;
  readonly onCreate: (
    name: string,
    role?: string,
    choices?: Readonly<Record<string, string>>,
  ) => Promise<string>;
  readonly permissions?: ApiTokenPermissions;
  readonly choices?: readonly ApiTokenChoice[];
  readonly errorMessage: (error: unknown) => string;
  /**
   * Show a failure outside the component, for example in a toast. With it,
   * the component shows no failure of its own.
   */
  readonly onError?: (message: string) => void;
  readonly labels: ApiTokenListLabels;
}

const noChoices: readonly ApiTokenChoice[] = [];

/** Ask for a token name, create the token, then show its secret one time. */
export function CreateTokenDialog({
  choices = noChoices,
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
  const shown = useMemo(() => tokenChoices(choices, role), [choices, role]);
  const values = useMemo(
    () =>
      Object.fromEntries(
        shown.map((choice) => [
          choice.id,
          state.values[choice.id] ?? choice.defaultValue,
        ]),
      ),
    [shown, state.values],
  );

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
          shown.length > 0
            ? await onCreate(trimmed, role, values)
            : role === undefined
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
    [errorMessage, name, onCreate, onError, pending, role, shown, values],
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
        {shown.map((choice) => (
          <RadioGroup
            disabled={pending}
            key={choice.id}
            label={choice.label}
            onChange={(value) => {
              setState((current) => ({
                ...current,
                values: { ...current.values, [choice.id]: value },
              }));
            }}
            options={choice.options}
            value={values[choice.id] ?? choice.defaultValue}
          />
        ))}
      </form>
      {failure === null ? null : (
        <InlineAlert tone="error">{failure}</InlineAlert>
      )}
    </Dialog>
  );
}
