import { useMemo, useRef, useState } from "react";

import { DateTime } from "./DateTime.js";
import { Button } from "./Button.js";
import { Card } from "./Card.js";
import { ConfirmationDialog } from "./ConfirmationDialog.js";
import { CreateTokenDialog } from "./CreateTokenDialog.js";
import { Icon } from "./Icon.js";
import { IconButton } from "./IconButton.js";
import { InlineEditableText } from "./InlineEditableText.js";
import {
  apiTokenListLabels,
  type ApiTokenListLabels,
} from "./identityLabels.js";
import { ItemList } from "./ItemList.js";
import { ItemRow } from "./ItemRow.js";
import type { RadioGroupOption } from "./RadioGroup.js";
import { Section } from "./Section.js";
import { useAsyncAction } from "./useAsyncAction.js";

export interface ApiTokenItem {
  readonly id: string;
  readonly name: string;
  readonly createdAt: string;
  readonly expiresAt?: string | null;
  readonly role?: string;
  readonly roleDetail?: string;
}

export interface ApiTokenPermissions {
  readonly defaultRole: string;
  readonly roles: readonly RadioGroupOption[];
  readonly onChange: (id: string, role: string) => Promise<void>;
}

export interface ApiTokenListProps {
  readonly items: readonly ApiTokenItem[];
  /** Create a token and resolve with its secret. The secret shows one time. */
  readonly onCreate: (name: string, role?: string) => Promise<string>;
  readonly onRename?: (id: string, name: string) => Promise<void>;
  readonly permissions?: ApiTokenPermissions;
  readonly onRevoke: (id: string) => Promise<void>;
  readonly errorMessage: (error: unknown) => string;
  /**
   * Show a failure outside the component, for example in a toast. With it,
   * the component shows no failure of its own.
   */
  readonly onError?: (message: string) => void;
  readonly labels?: ApiTokenListLabels;
}

const dateFormat: Intl.DateTimeFormatOptions = { dateStyle: "medium" };
const keyIcon = <Icon name="key" />;

interface TokenRowProps extends Pick<
  ApiTokenListProps,
  "errorMessage" | "onError" | "onRename" | "permissions"
> {
  readonly item: ApiTokenItem;
  readonly labels: ApiTokenListLabels;
  readonly onRevoke: (item: ApiTokenItem) => void;
}

function TokenRow({
  errorMessage,
  item,
  labels,
  onError,
  onRename,
  onRevoke,
  permissions,
}: TokenRowProps) {
  const edit = useAsyncAction(errorMessage, onError);
  const roleLabel = labels.role ?? "Role";
  const meta = useMemo(
    () => (
      <>
        {labels.created} <DateTime format={dateFormat} value={item.createdAt} />
        {item.expiresAt ? (
          <>
            {" · "}
            {labels.expires}{" "}
            <DateTime format={dateFormat} value={item.expiresAt} />
          </>
        ) : null}
        {item.roleDetail === undefined ? null : (
          <span className="od-token-role-detail">{item.roleDetail}</span>
        )}
        {edit.failure === null ? null : (
          <span className="od-token-error" role="alert">
            {edit.failure}
          </span>
        )}
      </>
    ),
    [edit.failure, item, labels],
  );
  const actions = useMemo(
    () => (
      <IconButton
        icon={<Icon name="trash" />}
        label={`${labels.revoke}: ${item.name}`}
        onClick={() => {
          onRevoke(item);
        }}
        tone="danger"
      />
    ),
    [item, labels, onRevoke],
  );
  const title =
    onRename === undefined ? (
      item.name
    ) : (
      <InlineEditableText
        label={`${labels.rename ?? "Rename"}: ${item.name}`}
        maxLength={100}
        onSave={async (name) => {
          const saved = await edit.run(() => onRename(item.id, name));
          if (!saved) throw new Error("Rename failed");
        }}
        value={item.name}
      />
    );
  return (
    <ItemRow
      actions={
        <>
          {permissions === undefined || item.role === undefined ? null : (
            <select
              aria-label={`${roleLabel}: ${item.name}`}
              className="od-role-select od-token-role-select"
              disabled={edit.pending}
              onChange={(event) => {
                const role = event.currentTarget.value;
                void edit.run(() => permissions.onChange(item.id, role));
              }}
              value={item.role}
            >
              {permissions.roles.map((role) => (
                <option
                  disabled={role.disabled}
                  key={role.value}
                  value={role.value}
                >
                  {role.label}
                </option>
              ))}
            </select>
          )}
          {actions}
        </>
      }
      icon={keyIcon}
      meta={meta}
      title={title}
    />
  );
}

/** The API tokens of one account, with create, reveal-once and revoke. */
export function ApiTokenList({
  errorMessage,
  items,
  labels = apiTokenListLabels,
  onCreate,
  onError,
  onRename,
  onRevoke,
  permissions,
}: ApiTokenListProps) {
  const createButton = useRef<HTMLButtonElement>(null);
  const [creating, setCreating] = useState(false);
  const [revoking, setRevoking] = useState<ApiTokenItem | null>(null);
  const revoke = useAsyncAction(errorMessage, onError);
  const closeRevoke = () => {
    revoke.reset();
    setRevoking(null);
  };

  const create = (
    <Button
      icon={<Icon name="plus" size={15} />}
      onClick={() => {
        setCreating(true);
      }}
      ref={createButton}
      variant="secondary"
    >
      {labels.create}
    </Button>
  );

  return (
    <Section actions={create} title={labels.title}>
      <Card className="od-api-token-card">
        <ItemList empty={labels.empty}>
          {items.map((item) => (
            <TokenRow
              errorMessage={errorMessage}
              item={item}
              key={item.id}
              labels={labels}
              {...(onError === undefined ? {} : { onError })}
              {...(onRename === undefined ? {} : { onRename })}
              onRevoke={setRevoking}
              {...(permissions === undefined ? {} : { permissions })}
            />
          ))}
        </ItemList>
      </Card>
      <CreateTokenDialog
        errorMessage={errorMessage}
        {...(onError === undefined ? {} : { onError })}
        labels={labels}
        onClose={() => {
          setCreating(false);
        }}
        onCreate={onCreate}
        open={creating}
        returnFocusRef={createButton}
        {...(permissions === undefined ? {} : { permissions })}
      />
      <ConfirmationDialog
        cancelLabel={labels.cancel}
        confirmLabel={labels.revoke}
        description={revoking?.name ?? ""}
        error={revoke.failure}
        onCancel={closeRevoke}
        onConfirm={() => {
          if (revoking === null) return;
          void revoke
            .run(() => onRevoke(revoking.id))
            .then((done) => {
              if (done) setRevoking(null);
            });
        }}
        open={revoking !== null}
        pending={revoke.pending}
        pendingLabel={labels.revoke}
        title={labels.revokeTitle}
        tone="danger"
      />
    </Section>
  );
}
