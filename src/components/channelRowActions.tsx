import type { ActionMenuItem } from "./ActionMenu.js";
import type { ChannelItem, ChannelListLabels } from "./channelLabels.js";
import { Icon } from "./Icon.js";

/** The menu of a row: reconnect, the actions of the host, then disconnect. */
export function rowActions(
  item: ChannelItem,
  labels: ChannelListLabels,
  reconnect: { readonly href: string } | (() => void) | null,
  onDisconnect: (item: ChannelItem) => void,
): readonly ActionMenuItem[] {
  return [
    ...(reconnect === null
      ? []
      : [
          {
            id: "reconnect",
            label: labels.reconnect,
            icon: <Icon name="retry" size={15} />,
            ...(typeof reconnect === "function"
              ? { onSelect: reconnect }
              : { href: reconnect.href }),
          },
        ]),
    ...(item.actions ?? []),
    {
      id: "disconnect",
      label: labels.disconnect,
      icon: <Icon name="trash" size={15} />,
      tone: "danger",
      onSelect: () => {
        onDisconnect(item);
      },
    },
  ];
}
