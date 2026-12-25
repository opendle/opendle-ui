import { type MouseEvent } from "react";
import type { NetworkName } from "./networks.js";
export interface InboxEntry {
    readonly id: string;
    readonly network: NetworkName;
    readonly authorName: string;
    readonly avatarUrl: string | null;
    readonly text: string;
    /** The time, already formatted. */
    readonly when: string;
    readonly createdAt: string;
    /** The post that the message is about. */
    readonly context?: string;
    /** A short state label, for example `Replied`, next to the time. */
    readonly status?: string;
    readonly href: string;
}
interface InboxGroup {
    readonly id: string;
    /** The post title above the group. Omit for standalone messages without a post. */
    readonly title?: string | null;
    /** Accessible name when the group has no post card. */
    readonly label?: string;
    readonly thumbnailUrl?: string | null;
    readonly items: readonly InboxEntry[];
    /** The number of messages next to the title, for example "40". */
    readonly count?: string;
    /** What the count says to a screen reader, for example "40 comments". */
    readonly countLabel?: string;
    /**
     * With `onToggle`, the post shows or hides its messages. A closed group
     * keeps the selected message in view.
     */
    readonly open?: boolean;
    readonly onToggle?: (open: boolean) => void;
    /** With it, a button after the rows asks for older messages of the group. */
    readonly onLoadMore?: () => void;
}
export interface InboxListProps {
    readonly items: readonly InboxEntry[];
    /** Groups in host order. Their items replace the flat list. */
    readonly groups?: readonly InboxGroup[];
    readonly selectedId?: string | null;
    /** Called for an unmodified click, with the event to prevent. */
    readonly onOpen?: (item: InboxEntry, event: MouseEvent<HTMLAnchorElement>) => void;
    readonly empty: string;
    /** With it, a button at the end asks for older messages. */
    readonly onLoadMore?: () => void;
    readonly moreLabel?: string;
    /** The label of the button of a group with `onLoadMore`. */
    readonly groupMoreLabel?: string;
    /** The accessible name of the list. */
    readonly label: string;
    readonly className?: string;
}
/** The messages of an inbox. Optional post cards keep related rows together. */
export declare function InboxList({ className, empty, groupMoreLabel, groups, items, label, moreLabel, onLoadMore, onOpen, selectedId, }: InboxListProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=InboxList.d.ts.map