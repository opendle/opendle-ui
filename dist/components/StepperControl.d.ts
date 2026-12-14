import { type ControlFieldProps } from "./controlField.js";
export interface StepperControlProps extends ControlFieldProps {
    readonly value: number;
    readonly min: number;
    readonly max: number;
    readonly step?: number;
    /** Receives a whole step value within `min` and `max`. */
    readonly onChange: (value: number) => void;
    readonly disabled?: boolean;
    readonly required?: boolean;
    readonly id?: string;
    readonly name?: string;
    /** The accessible name of the minus button. Default: "Decrease <label>". */
    readonly decreaseLabel?: string;
    /** The accessible name of the plus button. Default: "Increase <label>". */
    readonly increaseLabel?: string;
}
/**
 * A labelled whole-number field with minus and plus buttons. The arrow keys
 * of the number field also change the value. The value stays in the range.
 */
export declare function StepperControl({ className, decreaseLabel, disabled, error, help, id, increaseLabel, label, max, min, name, onChange, required, requirement, step, value, }: StepperControlProps): import("react").JSX.Element;
//# sourceMappingURL=StepperControl.d.ts.map