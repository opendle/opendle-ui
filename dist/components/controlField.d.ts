import type { ReactNode } from "react";
import type { FieldRequirement } from "./Form.js";
export interface ControlFieldProps {
    readonly className?: string;
    readonly controlClassName?: string;
    readonly error?: ReactNode;
    readonly help?: ReactNode;
    readonly label: ReactNode;
    readonly requirement?: FieldRequirement;
}
export declare function controlClassName(name: string, className?: string): string;
export declare function isControlRequired(required: boolean | undefined, requirement: FieldRequirement | undefined): boolean;
export declare function requirementProps(required: boolean | undefined, requirement: FieldRequirement | undefined): {
    readonly requirement?: FieldRequirement;
};
//# sourceMappingURL=controlField.d.ts.map