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

export function controlClassName(name: string, className?: string): string {
  return ["od-form-control", name, className].filter(Boolean).join(" ");
}

export function isControlRequired(
  required: boolean | undefined,
  requirement: FieldRequirement | undefined,
): boolean {
  return required === true || requirement === "required";
}

export function requirementProps(
  required: boolean | undefined,
  requirement: FieldRequirement | undefined,
): { readonly requirement?: FieldRequirement } {
  const value = isControlRequired(required, requirement)
    ? "required"
    : requirement;
  return value ? { requirement: value } : {};
}
