import { type MouseEvent, type ReactNode } from "react";
export interface SectionHelp {
    readonly href: string;
    readonly label: string;
}
export interface SectionProps {
    readonly title: ReactNode;
    /** When set, the section heading links to this path. */
    readonly titleHref?: string;
    /** Optional click handler for client-side navigation when `titleHref` is set. */
    readonly onTitleClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
    readonly actions?: ReactNode;
    /** An external documentation link shown as a quiet icon next to the title. */
    readonly help?: SectionHelp;
    readonly children: ReactNode;
    readonly className?: string;
    /** A fragment target, for example `notifications` for `#notifications`. */
    readonly id?: string;
}
/** A titled part of a page. */
export declare function Section({ actions, children, className, help, id, onTitleClick, title, titleHref, }: SectionProps): import("react").JSX.Element;
//# sourceMappingURL=Section.d.ts.map