import type { AriaAttributes } from "react";

import {
  isControlRequired,
  requirementProps,
  type ControlFieldProps,
} from "./controlField.js";
import { FormField } from "./Form.js";
import { Icon } from "./Icon.js";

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

interface StepperInputProps {
  readonly id?: string;
  readonly "aria-describedby"?: string;
  readonly "aria-invalid"?: AriaAttributes["aria-invalid"];
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly onChange: (value: number) => void;
  readonly disabled: boolean;
  readonly required: boolean;
  readonly name: string | undefined;
  readonly decreaseLabel: string;
  readonly increaseLabel: string;
}

function StepperInput({
  decreaseLabel,
  disabled,
  increaseLabel,
  max,
  min,
  name,
  onChange,
  required,
  step,
  value,
  ...aria
}: StepperInputProps) {
  const set = (next: number) => {
    const snapped = min + Math.round((next - min) / step) * step;
    const clamped = Math.min(max, Math.max(min, snapped));
    if (clamped !== value) onChange(clamped);
  };
  return (
    <div className="od-stepper" data-disabled={disabled ? "true" : undefined}>
      <button
        aria-label={decreaseLabel}
        className="od-stepper-button"
        disabled={disabled || value <= min}
        onClick={() => {
          set(value - step);
        }}
        tabIndex={-1}
        type="button"
      >
        <Icon name="minus" size={16} />
      </button>
      <input
        {...aria}
        className="od-stepper-input"
        disabled={disabled}
        inputMode="numeric"
        max={max}
        min={min}
        name={name}
        onChange={(event) => {
          const next = event.currentTarget.valueAsNumber;
          if (Number.isFinite(next)) set(next);
        }}
        required={required}
        step={step}
        type="number"
        value={value}
      />
      <button
        aria-label={increaseLabel}
        className="od-stepper-button"
        disabled={disabled || value >= max}
        onClick={() => {
          set(value + step);
        }}
        tabIndex={-1}
        type="button"
      >
        <Icon name="plus" size={16} />
      </button>
    </div>
  );
}

/**
 * A labelled whole-number field with minus and plus buttons. The arrow keys
 * of the number field also change the value. The value stays in the range.
 */
export function StepperControl({
  className,
  decreaseLabel,
  disabled = false,
  error,
  help,
  id,
  increaseLabel,
  label,
  max,
  min,
  name,
  onChange,
  required,
  requirement,
  step = 1,
  value,
}: StepperControlProps) {
  const text = typeof label === "string" ? label : "value";
  return (
    <FormField
      className={["od-stepper-control", className].filter(Boolean).join(" ")}
      error={error}
      help={help}
      label={label}
      {...requirementProps(required, requirement)}
    >
      <StepperInput
        {...(id === undefined ? {} : { id })}
        decreaseLabel={decreaseLabel ?? `Decrease ${text}`}
        disabled={disabled}
        increaseLabel={increaseLabel ?? `Increase ${text}`}
        max={max}
        min={min}
        name={name}
        onChange={onChange}
        required={isControlRequired(required, requirement)}
        step={step}
        value={value}
      />
    </FormField>
  );
}
