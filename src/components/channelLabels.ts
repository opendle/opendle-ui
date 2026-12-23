import type { ReactNode } from "react";

import type { ActionMenuItem } from "./ActionMenu.js";
import type { IconName } from "./Icon.js";
import type { NetworkName } from "./networks.js";

export interface ChannelSwitch {
  readonly id: string;
  readonly label: string;
  readonly on: boolean;
  /** The mark of the switch. In a narrow list, the switch shows only it. */
  readonly icon?: IconName;
  /** What the switch does. It shows on hover. */
  readonly description?: string;
  /** The connection does not support the function. */
  readonly disabled?: boolean;
  /** Why the function is not available. It shows on hover. */
  readonly disabledReason?: string;
  /**
   * The last read of a function that reads the network, for example the
   * comments. `at` is `null` before the first read. With
   * `ChannelList.onSwitchRefresh`, a button reads it now, also when the
   * switch is off. Set `canRefresh` to `false` to block the read button; with
   * `refreshDisabledReason`, the button stays disabled with that tooltip.
   */
  readonly sync?: {
    readonly at: string | null;
    readonly canRefresh?: boolean;
    readonly refreshDisabledReason?: string;
  };
}

/** A confirmation that the host shows before a switch change or a read. */
export interface ChannelConfirmation {
  readonly title: ReactNode;
  readonly description: ReactNode;
  readonly confirmLabel: string;
}

/** One connected account of a network. */
export interface ChannelItem {
  readonly id: string;
  readonly network: NetworkName;
  readonly name: string;
  /** The account on the network, for example `@name`. */
  readonly handle: string;
  readonly avatarUrl?: string | null;
  readonly tags: readonly string[];
  /** The authorization ended. The user must connect the account again. */
  readonly needsReconnect: boolean;
  readonly switches: readonly ChannelSwitch[];
  /** The host connection provider to use instead of native authorization. */
  readonly connectionProvider?: string;
  /** A visible host label for the connection route, for example `via Gateway`. */
  readonly connectionLabel?: string;
  /**
   * The address that starts a new authorization of this account. Without it,
   * a reconnection uses the address of the network.
   */
  readonly reconnectHref?: string;
  /** More actions of the host in the menu, between reconnect and disconnect. */
  readonly actions?: readonly ActionMenuItem[];
}

/** A network that the user can connect. */
export interface ChannelNetwork {
  /**
   * The ID of the choice. Give it when one network has more than one entry,
   * for example two kinds of authorization. The default is the network.
   */
  readonly id?: string;
  readonly network: NetworkName;
  readonly label: string;
  /** Short prerequisite or note shown below the network name. */
  readonly description?: string;
  /** The address that starts the authorization. Without it, a form shows. */
  readonly href?: string;
}

/** A host-owned connection flow, alongside the native networks. */
export interface ChannelConnectionProvider {
  readonly id: string;
  readonly label: string;
  /** Short prerequisite or note shown below the provider name. */
  readonly description?: string;
  /** A decorative mark. Without it, a generic connection mark shows. */
  readonly icon?: ReactNode;
  /** Called after the network picker closes. The host owns the next dialog. */
  readonly onSelect: () => void;
  /**
   * Connect this account of the provider again. Without it, a reconnection
   * calls `onSelect`.
   */
  readonly onReconnect?: (item: ChannelItem) => void;
}

export interface ChannelListLabels {
  readonly title: string;
  readonly connect: string;
  readonly connectTitle: string;
  /** The accessible name and placeholder of the network search. */
  readonly searchNetworks: string;
  /** The text when no network matches the search. */
  readonly noNetworks: string;
  readonly empty: string;
  /** The accessible name of the loading sign before the first answer. */
  readonly loading: string;
  readonly rename: string;
  readonly tags: string;
  /** The text after the fixed `#` in an empty tag input. */
  readonly addTag: string;
  readonly removeTag: string;
  readonly reconnect: string;
  readonly reconnectNeeded: string;
  /** The accessible name of the menu of a channel, before its name. */
  readonly moreActions: string;
  readonly disconnect: string;
  readonly disconnectTitle: string;
  readonly handle: string;
  readonly password: string;
  readonly submit: string;
  readonly back: string;
  readonly cancel: string;
  readonly close: string;
  /** The hidden text before the time of the last read. */
  readonly lastRead: string;
  /** The text of a function that was not read yet. */
  readonly neverRead: string;
  /** The accessible name of the read button, before the switch label. */
  readonly readNow: string;
}

export const channelListLabels: ChannelListLabels = {
  title: "Channels",
  connect: "Connect",
  connectTitle: "Connect a channel",
  searchNetworks: "Search networks",
  noNetworks: "No matching network",
  empty: "No channels",
  loading: "Loading channels",
  rename: "Rename",
  tags: "Tags",
  addTag: "add tag",
  removeTag: "Remove tag",
  reconnect: "Reconnect",
  reconnectNeeded: "Authorization ended",
  moreActions: "More actions",
  disconnect: "Disconnect",
  disconnectTitle: "Disconnect this channel?",
  handle: "Handle",
  password: "App password",
  submit: "Connect",
  back: "Back",
  cancel: "Cancel",
  close: "Close",
  lastRead: "Last read",
  neverRead: "Not read",
  readNow: "Read now",
};
