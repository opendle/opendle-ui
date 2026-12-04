import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useId } from "react";
import { classes } from "./classes.js";
import { SwitchControl } from "./FormControls.js";
import { Icon } from "./Icon.js";
import { IconButton } from "./IconButton.js";
/**
 * A switch that can inherit its value. While it inherits, it shows the
 * inherited value dimmed and an edit button that starts an override with
 * that value. An override shows a normal switch and a reset button.
 */
export function InheritedSwitchControl({ className, disabled = false, inherited, inheritedLabel = "Inherited", label, onChange, overrideLabel = "Override", resetLabel = "Use the inherited value", value, }) {
    const inherits = value === null;
    const sourceId = useId();
    return (_jsxs("span", { className: classes("od-inherited-switch", className), "data-inherited": inherits, title: inherits ? inheritedLabel : undefined, children: [_jsx(SwitchControl, { "aria-describedby": inherits ? sourceId : undefined, checked: value ?? inherited, disabled: disabled || inherits, label: label, onChange: (event) => {
                    onChange(event.currentTarget.checked);
                } }), _jsx(IconButton, { disabled: disabled, icon: _jsx(Icon, { name: inherits ? "edit" : "undo", size: 16 }), label: inherits ? overrideLabel : resetLabel, onClick: () => {
                    onChange(inherits ? inherited : null);
                } }), inherits ? (_jsx("span", { hidden: true, id: sourceId, children: inheritedLabel })) : null] }));
}
//# sourceMappingURL=InheritedSwitchControl.js.map