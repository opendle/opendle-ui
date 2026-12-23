import {
  useId,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type SyntheticEvent,
} from "react";

import { Button } from "./Button.js";
import type {
  ChannelConnectionProvider,
  ChannelListLabels,
  ChannelNetwork,
} from "./channelLabels.js";
import { Dialog } from "./Dialog.js";
import { TextControl } from "./FormControls.js";
import { Icon, NetworkIcon } from "./Icon.js";
import { InlineAlert } from "./InlineAlert.js";
import type { NetworkName } from "./networks.js";
import { SearchField } from "./SearchField.js";
import { useAsyncAction } from "./useAsyncAction.js";

export interface ConnectChannelDialogProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly networks: readonly ChannelNetwork[];
  readonly connectionProviders?: readonly ChannelConnectionProvider[];
  /** Open the form of this network at once, for a new connection of it. */
  readonly network?: NetworkName | null;
  /** Connect a network that has no authorization address. */
  readonly onPasswordConnect: (
    network: NetworkName,
    handle: string,
    password: string,
  ) => Promise<void>;
  readonly errorMessage: (error: unknown) => string | null;
  /**
   * Show a failure outside the component, for example in a toast. With it,
   * the component shows no failure of its own.
   */
  readonly onError?: (message: string) => void;
  readonly labels: ChannelListLabels;
  /** The first value of the handle field. */
  readonly handle?: string;
  /** A title in place of the network name, for example for a reconnection. */
  readonly title?: string;
}

const noConnectionProviders: readonly ChannelConnectionProvider[] = [];

/** Select a network, then go to its authorization or give an app password. */
export function ConnectChannelDialog({
  connectionProviders = noConnectionProviders,
  errorMessage,
  handle: initialHandle = "",
  labels,
  network = null,
  networks,
  onClose,
  onError,
  onPasswordConnect,
  open,
  title,
}: ConnectChannelDialogProps) {
  const formId = useId();
  const [selected, setSelected] = useState<NetworkName | null>(null);
  const [handle, setHandle] = useState(initialHandle);
  const [password, setPassword] = useState("");
  const connect = useAsyncAction(errorMessage, onError);
  const current = selected ?? network;
  const form = networks.find((entry) => entry.network === current) ?? null;

  const close = () => {
    setSelected(null);
    setHandle("");
    setPassword("");
    connect.reset();
    onClose();
  };

  const submit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (form === null || connect.pending) return;
    void connect
      .run(() => onPasswordConnect(form.network, handle.trim(), password))
      .then((done) => {
        if (done) close();
      });
  };

  return (
    <Dialog
      actions={
        form === null ? undefined : (
          <>
            {network === null ? (
              <Button
                disabled={connect.pending}
                onClick={() => {
                  setSelected(null);
                  connect.reset();
                }}
                variant="quiet"
              >
                {labels.back}
              </Button>
            ) : null}
            <Button
              disabled={handle.trim() === "" || password === ""}
              loading={connect.pending}
              form={formId}
              type="submit"
            >
              {labels.submit}
            </Button>
          </>
        )
      }
      className="od-connect-dialog"
      closeDisabled={connect.pending}
      closeLabel={labels.close}
      onClose={close}
      open={open}
      size="narrow"
      title={form === null ? labels.connectTitle : (title ?? form.label)}
    >
      {form === null ? (
        <ConnectChoiceList
          choices={connectChoices(
            connectionProviders,
            networks,
            (entry) => {
              close();
              entry.onSelect();
            },
            setSelected,
          )}
          labels={labels}
        />
      ) : (
        <form className="od-connect-form" id={formId} onSubmit={submit}>
          <TextControl
            autoCapitalize="none"
            autoComplete="username"
            data-dialog-initial-focus="true"
            label={labels.handle}
            onChange={(event) => {
              setHandle(event.currentTarget.value);
            }}
            spellCheck={false}
            value={handle}
          />
          <TextControl
            autoComplete="off"
            label={labels.password}
            type="password"
            onChange={(event) => {
              setPassword(event.currentTarget.value);
            }}
            spellCheck={false}
            value={password}
          />
        </form>
      )}
      {connect.failure === null ? null : (
        <InlineAlert tone="error">{connect.failure}</InlineAlert>
      )}
    </Dialog>
  );
}

interface ConnectChoice {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
  readonly mark: ReactNode;
  /** The address of an authorization. Without it, `select` runs. */
  readonly href?: string;
  readonly select: () => void;
}

function connectChoices(
  providers: readonly ChannelConnectionProvider[],
  networks: readonly ChannelNetwork[],
  selectProvider: (entry: ChannelConnectionProvider) => void,
  selectNetwork: (network: NetworkName) => void,
): ConnectChoice[] {
  return [
    ...providers.map((entry) => ({
      id: `provider-${entry.id}`,
      label: entry.label,
      ...(entry.description === undefined
        ? {}
        : { description: entry.description }),
      mark: (
        <span className="od-connect-option-icon">
          {entry.icon ?? <Icon name="link" size={16} />}
        </span>
      ),
      select: () => {
        selectProvider(entry);
      },
    })),
    ...networks.map((entry) => ({
      id: `network-${entry.id ?? entry.network}`,
      label: entry.label,
      ...(entry.description === undefined
        ? {}
        : { description: entry.description }),
      mark: <NetworkIcon badge network={entry.network} />,
      ...(entry.href === undefined ? {} : { href: entry.href }),
      select: () => {
        selectNetwork(entry.network);
      },
    })),
  ].toSorted((first, second) => first.label.localeCompare(second.label));
}

function activate(choice: ConnectChoice) {
  if (choice.href === undefined) choice.select();
  else window.location.assign(choice.href);
}

/** A search field that filters the choices and moves through them. */
function ConnectChoiceList({
  choices,
  labels,
}: {
  readonly choices: readonly ConnectChoice[];
  readonly labels: ChannelListLabels;
}) {
  const listId = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const needle = query.trim().toLocaleLowerCase();
  const visible = choices.filter((choice) =>
    choice.label.toLocaleLowerCase().includes(needle),
  );
  const current =
    visible.length === 0 ? -1 : Math.min(active, visible.length - 1);
  const optionId = (index: number) => `${listId}-${String(index)}`;

  const move = (index: number) => {
    setActive(index);
    document
      .getElementById(optionId(index))
      ?.scrollIntoView({ block: "nearest" });
  };

  const keyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const last = visible.length - 1;
    if (last < 0) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (event.key === "ArrowDown") move(current >= last ? 0 : current + 1);
      else move(current <= 0 ? last : current - 1);
      return;
    }
    const choice = visible[current];
    if (event.key === "Enter" && choice !== undefined) {
      event.preventDefault();
      activate(choice);
    }
  };

  return (
    <div className="od-connect-picker">
      <SearchField
        aria-activedescendant={current < 0 ? undefined : optionId(current)}
        aria-autocomplete="list"
        aria-controls={listId}
        aria-expanded
        autoComplete="off"
        className="od-connect-search"
        data-dialog-initial-focus="true"
        label={labels.searchNetworks}
        onChange={(event) => {
          setQuery(event.currentTarget.value);
          setActive(0);
        }}
        onKeyDown={keyDown}
        role="combobox"
        spellCheck={false}
        value={query}
      />
      {/* The results keep the height of all choices: the search stays in place. */}
      <div
        className="od-connect-results"
        style={{ "--od-connect-rows": choices.length } as CSSProperties}
      >
        {/* react-doctor-disable-next-line react-doctor/no-noninteractive-element-to-interactive-role, react-doctor/click-events-have-key-events -- The ARIA combobox pattern: the search field has the focus and the keys, and a press on the list must not take the focus. */}
        <ul
          aria-label={labels.connectTitle}
          className="od-connect-options"
          id={listId}
          onMouseDown={(event) => {
            event.preventDefault();
          }}
          role="listbox"
        >
          {visible.map((choice, index) => (
            // react-doctor-disable-next-line react-doctor/no-noninteractive-element-to-interactive-role, react-doctor/click-events-have-key-events -- An option of the ARIA combobox pattern: the keys of the search field choose it, and a pointer clicks it.
            <li
              aria-selected={index === current}
              className="od-connect-option"
              data-active={index === current || undefined}
              id={optionId(index)}
              key={choice.id}
              onClick={() => {
                activate(choice);
              }}
              onPointerMove={() => {
                if (index !== current) setActive(index);
              }}
              role="option"
            >
              {choice.mark}
              <span className="od-connect-option-text">
                <span>{choice.label}</span>
                {choice.description === undefined ? null : (
                  <span className="od-connect-option-description">
                    {choice.description}
                  </span>
                )}
              </span>
              <Icon
                name={
                  choice.href === undefined ? "chevron-right" : "external-link"
                }
                size={15}
              />
            </li>
          ))}
        </ul>
        <p className="od-connect-empty" role="status">
          {visible.length === 0 ? labels.noNetworks : null}
        </p>
      </div>
    </div>
  );
}
