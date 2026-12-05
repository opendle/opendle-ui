import { useMemo, useRef, useState, type ReactNode } from "react";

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
import { LoadingIndicator } from "./LoadingIndicator.js";
import type { RadioGroupOption } from "./RadioGroup.js";
import { RelativeTime } from "./RelativeTime.js";
import { Section, type SectionHelp } from "./Section.js";
import { tokenChoices, type ApiTokenChoice } from "./apiTokenChoices.js";
import { useAsyncAction } from "./useAsyncAction.js";

export interface ApiTokenItem {
  readonly id: string;
  readonly name: string;
  readonly createdAt: string;
  readonly expiresAt?: string | null;
  readonly role?: string;
  readonly roleDetail?: string;
  /** The value of each `ApiTokenChoice`, by its ID. */
  readonly choices?: Readonly<Record<string, string>>;
  /** The last use: `null` before the first use. Omit it to hide the use. */
  readonly lastUsedAt?: string | null;
}

export interface ApiTokenPermissions {
  readonly defaultRole: string;
  readonly roles: readonly RadioGroupOption[];
  readonly onChange: (id: string, role: string) => Promise<void>;
}

export interface ApiTokenListProps {
  readonly items: readonly ApiTokenItem[];
  /**
   * Create a token and resolve with its secret. The secret shows one time.
   * Without it, the list has no create button.
   */
  readonly onCreate?: (
    name: string,
    role?: string,
    choices?: Readonly<Record<string, string>>,
  ) => Promise<string>;
  readonly onRename?: (id: string, name: string) => Promise<void>;
  readonly permissions?: ApiTokenPermissions;
  /** More settings of each token, after the role. */
  readonly choices?: readonly ApiTokenChoice[];
  /** Revoke a token. Without it, the rows have no revoke button. */
  readonly onRevoke?: (id: string) => Promise<void>;
  readonly errorMessage: (error: unknown) => string;
  /**
   * Show a failure outside the component, for example in a toast. With it,
   * the component shows no failure of its own.
   */
  readonly onError?: (message: string) => void;
  readonly labels?: ApiTokenListLabels;
  /** Show a loading sign in place of the rows and of the empty text. */
  readonly loading?: boolean;
  /** The icon of each row. The default is a key. */
  readonly itemIcon?: ReactNode;
  readonly help?: SectionHelp;
}

const dateFormat: Intl.DateTimeFormatOptions = { dateStyle: "medium" };
const keyIcon = <Icon name="key" />;

interface TokenRowProps extends Pick<
  ApiTokenListProps,
  "errorMessage" | "onError" | "onRename" | "permissions"
> {
  readonly choices: readonly ApiTokenChoice[];
  readonly icon: ReactNode;
  readonly item: ApiTokenItem;
  readonly labels: ApiTokenListLabels;
  readonly onRevoke?: (item: ApiTokenItem) => void;
}

function TokenRow({
  choices,
  errorMessage,
  icon,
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
        {item.lastUsedAt === undefined ? null : (
          <>
            {" · "}
            {item.lastUsedAt === null ? (
              labels.neverUsed
            ) : (
              <>
                {labels.lastUsed} <RelativeTime value={item.lastUsedAt} />
              </>
            )}
          </>
        )}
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
    () =>
      onRevoke === undefined ? null : (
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
          {tokenChoices(choices, item.role).map((choice) => {
            const value = item.choices?.[choice.id];
            return value === undefined ? null : (
              <select
                aria-label={`${choice.label}: ${item.name}`}
                className="od-role-select od-token-choice-select"
                disabled={edit.pending}
                key={choice.id}
                onChange={(event) => {
                  const next = event.currentTarget.value;
                  void edit.run(() => choice.onChange(item.id, next));
                }}
                value={value}
              >
                {choice.options.map((option) => (
                  <option
                    disabled={option.disabled}
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            );
          })}
          {actions}
        </>
      }
      icon={icon}
      meta={meta}
      title={title}
    />
  );
}

const noChoices: readonly ApiTokenChoice[] = [];

/** The API tokens of one account, with create, reveal-once and revoke. */
export function ApiTokenList({
  choices = noChoices,
  errorMessage,
  help,
  itemIcon = keyIcon,
  items,
  labels = apiTokenListLabels,
  loading = false,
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

  const create =
    onCreate === undefined ? undefined : (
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
    <Section
      actions={create}
      {...(help === undefined ? {} : { help })}
      title={labels.title}
    >
      <Card className="od-api-token-card">
        {loading ? (
          <LoadingIndicator block label={labels.loading ?? labels.title} />
        ) : (
          <ItemList empty={labels.empty}>
            {items.map((item) => (
              <TokenRow
                choices={choices}
                errorMessage={errorMessage}
                icon={itemIcon}
                item={item}
                key={item.id}
                labels={labels}
                {...(onError === undefined ? {} : { onError })}
                {...(onRename === undefined ? {} : { onRename })}
                {...(onRevoke === undefined ? {} : { onRevoke: setRevoking })}
                {...(permissions === undefined ? {} : { permissions })}
              />
            ))}
          </ItemList>
        )}
      </Card>
      {onCreate === undefined ? null : (
        <CreateTokenDialog
          choices={choices}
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
      )}
      {onRevoke === undefined ? null : (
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
      )}
    </Section>
  );
}
