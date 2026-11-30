import type { ReactNode } from "react";

import { classes } from "./classes.js";
import { Icon } from "./Icon.js";

export interface OverrideFieldProps {
  readonly children: ReactNode;
  readonly className?: string;
  /**
   * The visible label of the field. With a label, a heading row shows the
   * label, the mark, the reset button and `aside` above the control.
   * Without it, the mark and the reset button follow the control on its row.
   */
  readonly label?: ReactNode;
  /** Content at the end of the heading row, for example a character count. */
  readonly aside?: ReactNode;
  /** The field has its own value in place of the inherited value. */
  readonly overridden: boolean;
  /** Use the inherited value again. */
  readonly onReset: () => void;
  /** The accessible name and tooltip of the reset button. */
  readonly resetLabel: string;
  /** The visible text of the reset button. */
  readonly resetText?: string;
  readonly disabled?: boolean;
}

/**
 * A field that can have its own value in place of an inherited one, for
 * example the text of one channel over the shared text. An own value shows
 * a quiet mark and a button that returns to the inherited value.
 */
export function OverrideField({
  aside,
  children,
  className,
  disabled = false,
  label,
  onReset,
  overridden,
  resetLabel,
  resetText = "Reset",
}: OverrideFieldProps) {
  const mark = overridden ? (
    <>
      <span aria-hidden="true" className="od-override-field-mark" />
      <button
        aria-label={resetLabel}
        className="od-override-field-reset"
        disabled={disabled}
        onClick={onReset}
        title={resetLabel}
        type="button"
      >
        <Icon name="undo" size={13} />
        <span>{resetText}</span>
      </button>
    </>
  ) : null;
  if (label === undefined)
    return (
      <div
        className={classes("od-override-field", className)}
        data-layout="inline"
        data-overridden={overridden}
      >
        <div className="od-override-field-control">{children}</div>
        {mark}
      </div>
    );
  return (
    <div
      className={classes("od-override-field", className)}
      data-overridden={overridden}
    >
      <div className="od-override-field-heading">
        <div className="od-override-field-label">{label}</div>
        {mark}
        {aside === undefined ? null : (
          <div className="od-override-field-aside">{aside}</div>
        )}
      </div>
      {children}
    </div>
  );
}
