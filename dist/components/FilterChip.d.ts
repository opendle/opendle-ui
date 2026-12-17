import type { ReactNode } from "react";
import { type IconName } from "./Icon.js";
export interface FilterChipProps {
    /** The value of the filter, for example a range of days. */
    readonly children: ReactNode;
    /** The accessible name of the remove button, for example "Show all days". */
    readonly removeLabel: string;
    readonly onRemove: () => void;
    readonly icon?: IconName;
    readonly className?: string;
}
/**
 * One active filter that is not in the filter row, for example the days of
 * a link from a chart. The button removes it.
 */
export declare function FilterChip({ children, className, icon, onRemove, removeLabel, }: FilterChipProps): import("react").JSX.Element;
//# sourceMappingURL=FilterChip.d.ts.map