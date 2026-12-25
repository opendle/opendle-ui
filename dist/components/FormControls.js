import { jsx as _jsx } from "react/jsx-runtime";
import { controlClassName, isControlRequired, requirementProps, } from "./controlField.js";
import { FormField } from "./Form.js";
export function TextControl({ className, controlClassName: controlClass, error, help, label, onChange, requirement, required, ...props }) {
    return (_jsx(FormField, { className: ["od-text-control", className].filter(Boolean).join(" "), error: error, help: help, label: label, ...requirementProps(required, requirement), children: _jsx("input", { ...props, className: controlClassName("od-text-control-input", controlClass), onChange: onChange, required: isControlRequired(required, requirement), type: props.type ?? "text" }) }));
}
export function NumberControl({ className, controlClassName: controlClass, error, help, label, requirement, required, ...props }) {
    return (_jsx(FormField, { className: ["od-number-control", className].filter(Boolean).join(" "), error: error, help: help, label: label, ...requirementProps(required, requirement), children: _jsx("input", { ...props, className: controlClassName("od-number-control-input", controlClass), required: isControlRequired(required, requirement), type: "number" }) }));
}
export function SelectControl({ children, className, controlClassName: controlClass, error, help, label, onKeyDown, requirement, required, ...props }) {
    const dropdown = !props.multiple && props.size === undefined;
    return (_jsx(FormField, { className: ["od-select-control", className].filter(Boolean).join(" "), error: error, help: help, label: label, ...requirementProps(required, requirement), children: _jsx("select", { ...props, className: controlClassName(dropdown
                ? "od-select-control-input od-select-control-dropdown"
                : "od-select-control-input", controlClass), onKeyDown: (event) => {
                onKeyDown?.(event);
                // An open list has the focus on an option: Escape closes only the list.
                if (event.key === "Escape" &&
                    event.target instanceof HTMLOptionElement)
                    event.stopPropagation();
            }, required: isControlRequired(required, requirement), children: children }) }));
}
export function CheckboxControl({ appearance = "default", checked, className, controlClassName: controlClass, error, help, label, onChange, requirement, required, ...props }) {
    return (_jsx(FormField, { className: ["od-checkbox-control", className].filter(Boolean).join(" "), "data-appearance": appearance, error: error, help: help, label: label, orientation: "inline", ...requirementProps(required, requirement), children: _jsx("input", { ...props, checked: checked, className: controlClassName("od-checkbox-control-input", controlClass), onChange: onChange, required: isControlRequired(required, requirement), type: "checkbox" }) }));
}
/** A named wrapping group for compact native checkbox choices. */
export function CheckboxChipGroup({ label, children, className, ...props }) {
    return (_jsx("fieldset", { ...props, "aria-label": label, className: ["od-checkbox-chip-group", className]
            .filter(Boolean)
            .join(" "), children: children }));
}
export function SwitchControl({ checked, className, controlClassName: controlClass, error, help, label, onChange, requirement, required, ...props }) {
    return (_jsx(FormField, { className: ["od-switch-control", className].filter(Boolean).join(" "), error: error, help: help, label: label, orientation: "inline", ...requirementProps(required, requirement), children: _jsx("input", { ...props, "aria-checked": checked, checked: checked, className: controlClassName("od-switch-control-input", controlClass), onChange: onChange, required: isControlRequired(required, requirement), role: "switch", type: "checkbox" }) }));
}
//# sourceMappingURL=FormControls.js.map