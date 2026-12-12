import type { ChangeEventHandler } from "react";

import {
  AutoGrowTextarea,
  type AutoGrowTextareaProps,
} from "./AutoGrowTextarea.js";
import { CharacterCount } from "./CharacterCount.js";
import {
  controlClassName,
  isControlRequired,
  requirementProps,
  type ControlFieldProps,
} from "./controlField.js";
import { FormField } from "./Form.js";

export interface TextareaControlProps
  extends
    Omit<AutoGrowTextareaProps, "className" | "defaultValue">,
    ControlFieldProps {
  readonly onChange: ChangeEventHandler<HTMLTextAreaElement>;
  readonly value: string;
}

export function TextareaControl({
  className,
  controlClassName: controlClass,
  error,
  help,
  label,
  requirement,
  required,
  ...props
}: TextareaControlProps) {
  return (
    <FormField
      className={["od-textarea-control", className].filter(Boolean).join(" ")}
      error={error}
      help={
        props.maxLength === undefined ? (
          help
        ) : (
          <>
            {help}
            <CharacterCount
              limit={props.maxLength}
              value={props.value.length}
            />
          </>
        )
      }
      label={label}
      {...requirementProps(required, requirement)}
    >
      <AutoGrowTextarea
        {...props}
        className={controlClassName("od-textarea-control-input", controlClass)}
        required={isControlRequired(required, requirement)}
      />
    </FormField>
  );
}
