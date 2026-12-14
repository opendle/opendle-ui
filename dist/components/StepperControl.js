import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { isControlRequired, requirementProps, } from "./controlField.js";
import { FormField } from "./Form.js";
import { Icon } from "./Icon.js";
function StepperInput({ decreaseLabel, disabled, increaseLabel, max, min, name, onChange, required, step, value, ...aria }) {
    const set = (next) => {
        const snapped = min + Math.round((next - min) / step) * step;
        const clamped = Math.min(max, Math.max(min, snapped));
        if (clamped !== value)
            onChange(clamped);
    };
    return (_jsxs("div", { className: "od-stepper", "data-disabled": disabled ? "true" : undefined, children: [_jsx("button", { "aria-label": decreaseLabel, className: "od-stepper-button", disabled: disabled || value <= min, onClick: () => {
                    set(value - step);
                }, tabIndex: -1, type: "button", children: _jsx(Icon, { name: "minus", size: 16 }) }), _jsx("input", { ...aria, className: "od-stepper-input", disabled: disabled, inputMode: "numeric", max: max, min: min, name: name, onChange: (event) => {
                    const next = event.currentTarget.valueAsNumber;
                    if (Number.isFinite(next))
                        set(next);
                }, required: required, step: step, type: "number", value: value }), _jsx("button", { "aria-label": increaseLabel, className: "od-stepper-button", disabled: disabled || value >= max, onClick: () => {
                    set(value + step);
                }, tabIndex: -1, type: "button", children: _jsx(Icon, { name: "plus", size: 16 }) })] }));
}
/**
 * A labelled whole-number field with minus and plus buttons. The arrow keys
 * of the number field also change the value. The value stays in the range.
 */
export function StepperControl({ className, decreaseLabel, disabled = false, error, help, id, increaseLabel, label, max, min, name, onChange, required, requirement, step = 1, value, }) {
    const text = typeof label === "string" ? label : "value";
    return (_jsx(FormField, { className: ["od-stepper-control", className].filter(Boolean).join(" "), error: error, help: help, label: label, ...requirementProps(required, requirement), children: _jsx(StepperInput, { ...(id === undefined ? {} : { id }), decreaseLabel: decreaseLabel ?? `Decrease ${text}`, disabled: disabled, increaseLabel: increaseLabel ?? `Increase ${text}`, max: max, min: min, name: name, onChange: onChange, required: isControlRequired(required, requirement), step: step, value: value }) }));
}
//# sourceMappingURL=StepperControl.js.map