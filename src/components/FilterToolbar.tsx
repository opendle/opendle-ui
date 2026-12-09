import type { ReactNode } from "react";

import { classes } from "./classes.js";

export interface FilterToolbarProps {
  /** The tabs of the view, for example `Tabs`, at the start of the row. */
  readonly start?: ReactNode;
  /** The filters of the view, for example `TagFilterBar`. They follow the tabs. */
  readonly children?: ReactNode;
  /** A `SearchField`, always at the end of the row, in a compact width. */
  readonly end?: ReactNode;
  /** Page actions or trailing controls at the end of the row, after `end`. */
  readonly actions?: ReactNode;
  readonly className?: string;
}

const isEmpty = (node: ReactNode) => node === undefined || node === null;

/**
 * The one toolbar of a list view: tabs, then filters, then search and actions.
 * When the row has no room, the tabs stay above the content and the filters,
 * the search and the actions go on the line above them. A narrow toolbar puts
 * each part on its own line.
 */
export function FilterToolbar({
  actions,
  children,
  className,
  end,
  start,
}: FilterToolbarProps) {
  const hasTabs = !isEmpty(start);
  const hasEnd = !isEmpty(end);
  const hasActions = !isEmpty(actions);
  return (
    <div
      className={classes("od-filter-toolbar", className)}
      data-tabs={hasTabs}
    >
      <div className="od-filter-toolbar-row">
        {hasTabs ? <div className="od-filter-toolbar-tabs">{start}</div> : null}
        <div className="od-filter-toolbar-controls">
          <div className="od-filter-toolbar-filters">{children}</div>
          {hasEnd || hasActions ? (
            <div className="od-filter-toolbar-end" data-search={hasEnd}>
              {hasEnd ? (
                <div className="od-filter-toolbar-search">{end}</div>
              ) : null}
              {hasActions ? (
                <div className="od-filter-toolbar-actions">{actions}</div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
