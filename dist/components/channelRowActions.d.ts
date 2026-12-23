import type { ActionMenuItem } from "./ActionMenu.js";
import type { ChannelItem, ChannelListLabels } from "./channelLabels.js";
/** The menu of a row: reconnect, the actions of the host, then disconnect. */
export declare function rowActions(item: ChannelItem, labels: ChannelListLabels, reconnect: {
    readonly href: string;
} | (() => void) | null, onDisconnect: (item: ChannelItem) => void): readonly ActionMenuItem[];
//# sourceMappingURL=channelRowActions.d.ts.map