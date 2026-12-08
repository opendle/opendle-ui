import { type MouseEvent, type ReactNode } from "react";
export interface QuickSwitcherItem {
    /** Unique in the complete list. */
    readonly id: string;
    readonly label: string;
    /** A muted second line, for example the type and the state. */
    readonly description?: string;
    /** A short tag at the end of the row, for example `Project`. */
    readonly meta?: string;
    readonly href: string;
    /** A square picture. The first letter of the label replaces it on error. */
    readonly imageUrl?: string | null;
}
export interface QuickSwitcherSection {
    readonly id: string;
    readonly label: string;
    readonly items: readonly QuickSwitcherItem[];
    /**
     * Shown in place of the items when the section is empty and another
     * section has items. Without it, an empty section is hidden.
     */
    readonly emptyLabel?: string;
}
export interface QuickSwitcherProps {
    readonly open: boolean;
    /** The accessible name of the dialog and of the search input. */
    readonly label: string;
    /** The placeholder. The default is the label. */
    readonly placeholder?: string;
    readonly query: string;
    readonly onQueryChange: (query: string) => void;
    /**
     * Enter in the input, or a pause of `searchDelay` after a change. The
     * focus stays in the input.
     */
    readonly onSearch: (query: string) => void;
    /**
     * Milliseconds without a change in the input before `onSearch`. Without
     * it, only Enter starts the search.
     */
    readonly searchDelay?: number;
    /**
     * `list` (the default) puts the sections one below the other. `columns`
     * puts them side by side; Left and Right move between the columns. A
     * narrow screen stacks the columns.
     */
    readonly layout?: "list" | "columns";
    readonly sections: readonly QuickSwitcherSection[];
    readonly loading?: boolean;
    readonly loadingLabel?: string;
    /** The close button. It shows only on a narrow screen, without Escape. */
    readonly closeLabel?: string;
    /** Shown when no section has an item and nothing loads. */
    readonly empty?: ReactNode;
    /**
     * A click or Enter on a result. Call `event.preventDefault()` to replace
     * the native navigation, for example with a client-side route change.
     */
    readonly onSelect: (item: QuickSwitcherItem, event: MouseEvent<HTMLAnchorElement>) => void;
    readonly onClose: () => void;
}
/**
 * A centred search dialog that jumps to a record. The input has the focus
 * when it opens. Up and Down move between the input and the results in a
 * loop, Left and Right move between columns, Enter in the input starts the
 * search, Enter on a result opens it, and Escape closes the dialog. The host
 * owns the data and the search.
 */
export declare function QuickSwitcher({ closeLabel, empty, label, layout, loading, loadingLabel, onClose, onQueryChange, onSearch, onSelect, open, placeholder, query, searchDelay, sections, }: QuickSwitcherProps): import("react").JSX.Element;
/**
 * Call `onTrigger` for Ctrl+K, or Command+K on a Mac, anywhere in the page,
 * also in a text field. The browser action of the keys does not occur.
 */
export declare function useQuickSwitcherShortcut(onTrigger: () => void, key?: string): void;
//# sourceMappingURL=QuickSwitcher.d.ts.map