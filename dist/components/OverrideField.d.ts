import type { ReactNode } from "react";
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
export declare function OverrideField({ aside, children, className, disabled, label, onReset, overridden, resetLabel, resetText, }: OverrideFieldProps): import("react").JSX.Element;
//# sourceMappingURL=OverrideField.d.ts.map