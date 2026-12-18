import { type ChangeEventHandler, type InputHTMLAttributes, type Ref } from "react";
export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "checked" | "children" | "defaultChecked" | "onChange" | "type"> {
    readonly checked: boolean;
    /** Show the mixed state, for example when some items of a group are selected. */
    readonly indeterminate?: boolean;
    readonly onChange: ChangeEventHandler<HTMLInputElement>;
    readonly ref?: Ref<HTMLInputElement>;
}
/**
 * A native controlled checkbox with the mixed state. The browser gives the
 * mixed state to assistive technology. The host gives the label and the style.
 */
export declare function Checkbox({ indeterminate, ref, ...props }: CheckboxProps): import("react").JSX.Element;
//# sourceMappingURL=Checkbox.d.ts.map