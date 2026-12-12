import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { AutoGrowTextarea, } from "./AutoGrowTextarea.js";
import { CharacterCount } from "./CharacterCount.js";
import { controlClassName, isControlRequired, requirementProps, } from "./controlField.js";
import { FormField } from "./Form.js";
export function TextareaControl({ className, controlClassName: controlClass, error, help, label, requirement, required, ...props }) {
    return (_jsx(FormField, { className: ["od-textarea-control", className].filter(Boolean).join(" "), error: error, help: props.maxLength === undefined ? (help) : (_jsxs(_Fragment, { children: [help, _jsx(CharacterCount, { limit: props.maxLength, value: props.value.length })] })), label: label, ...requirementProps(required, requirement), children: _jsx(AutoGrowTextarea, { ...props, className: controlClassName("od-textarea-control-input", controlClass), required: isControlRequired(required, requirement) }) }));
}
//# sourceMappingURL=TextareaControl.js.map