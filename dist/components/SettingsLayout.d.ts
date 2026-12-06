import { type MouseEvent, type ReactNode } from "react";
export interface SettingsNavigationItem {
    /** Unique in all groups. */
    readonly id: string;
    readonly label: string;
    readonly href: string;
    readonly icon: ReactNode;
}
export interface SettingsNavigationGroup {
    readonly id: string;
    readonly label: string;
    readonly items: readonly SettingsNavigationItem[];
}
export interface SettingsLayoutProps {
    /** The page heading above the navigation, for example `Settings`. */
    readonly title?: ReactNode;
    /** The accessible name of the section navigation. */
    readonly label: string;
    readonly groups: readonly SettingsNavigationGroup[];
    /** The `id` of the item of the open section. */
    readonly current: string;
    /** A click on a section link, for example for the router of the host. */
    readonly onNavigate?: (event: MouseEvent<HTMLAnchorElement>) => void;
    /** `default` keeps content to a readable 60rem column; `wide` fills the space. */
    readonly contentWidth?: "default" | "wide";
    readonly children: ReactNode;
    readonly className?: string;
}
/**
 * A settings area: a section navigation in groups, then the open section.
 * The navigation is a column beside the section in a wide container and a
 * row that scrolls horizontally above it in a narrow container.
 */
export declare function SettingsLayout({ children, className, contentWidth, current, groups, label, onNavigate, title, }: SettingsLayoutProps): import("react").JSX.Element;
//# sourceMappingURL=SettingsLayout.d.ts.map