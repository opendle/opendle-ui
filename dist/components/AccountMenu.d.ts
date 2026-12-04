import { type MouseEvent, type ReactNode } from "react";
export interface AccountMenuItem {
    readonly id: string;
    readonly label: string;
    readonly icon?: ReactNode;
    /** A second line below the label, for example who sent an invitation. */
    readonly detail?: string;
    /** Mark the selected entry of a section of choices. */
    readonly current?: boolean;
    /** Open a link in place of calling `onSelect`. External `http(s)` links open in a new tab. */
    readonly href?: string;
    readonly onSelect?: () => void;
}
export interface AccountMenuSection {
    readonly id: string;
    /** The accessible name of the section. */
    readonly label?: string;
    readonly items: readonly AccountMenuItem[];
}
/**
 * A small value on the card that is a link of its own, for example the
 * credits that are left. It shows only while the name shows.
 */
export interface AccountMenuBadge {
    /** The short value, for example `1.2k`. */
    readonly text: string;
    /** The accessible name and the tooltip, for example `1,234 credits left`. */
    readonly label: string;
    readonly href: string;
    /** `warning` when the value is low, `danger` when nothing is left. */
    readonly tone?: "neutral" | "warning" | "danger";
    readonly onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
}
export interface AccountMenuProps {
    /** An `Avatar` element. */
    readonly avatar: ReactNode;
    readonly name: string;
    readonly sections: readonly AccountMenuSection[];
    readonly className?: string;
    /** Use a card trigger and open the menu below it. */
    readonly appearance?: "account" | "workspace";
    readonly detail?: string;
    readonly label?: string;
    /**
     * A count badge on the trigger, for example open invitations. Zero shows
     * no badge.
     */
    readonly count?: number;
    /** The accessible text of the count, for example `2 invitations`. */
    readonly countLabel?: string;
    /** A link beside the name, outside the menu button. */
    readonly badge?: AccountMenuBadge;
}
/**
 * The signed-in person at the end of the application sidebar. A press opens
 * a menu with the actions of the account.
 */
export declare function AccountMenu({ avatar, appearance, badge, className, count, countLabel, detail, label, name, sections, }: AccountMenuProps): import("react").JSX.Element;
//# sourceMappingURL=AccountMenu.d.ts.map