import type { ChangeEventHandler } from "react";
import { type AutoGrowTextareaProps } from "./AutoGrowTextarea.js";
import { type ControlFieldProps } from "./controlField.js";
export interface TextareaControlProps extends Omit<AutoGrowTextareaProps, "className" | "defaultValue">, ControlFieldProps {
    readonly onChange: ChangeEventHandler<HTMLTextAreaElement>;
    readonly value: string;
}
export declare function TextareaControl({ className, controlClassName: controlClass, error, help, label, requirement, required, ...props }: TextareaControlProps): import("react").JSX.Element;
//# sourceMappingURL=TextareaControl.d.ts.map