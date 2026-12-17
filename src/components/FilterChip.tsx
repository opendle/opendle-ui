import type { ReactNode } from "react";

import { classes } from "./classes.js";
import { Icon, type IconName } from "./Icon.js";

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
export function FilterChip({
  children,
  className,
  icon,
  onRemove,
  removeLabel,
}: FilterChipProps) {
  return (
    <span className={classes("od-filter-chip", className)}>
      {icon === undefined ? null : <Icon name={icon} size={14} />}
      <span className="od-filter-chip-label">{children}</span>
      <button
        aria-label={removeLabel}
        className="od-filter-chip-remove"
        onClick={onRemove}
        title={removeLabel}
        type="button"
      >
        <Icon name="close" size={14} />
      </button>
    </span>
  );
}
