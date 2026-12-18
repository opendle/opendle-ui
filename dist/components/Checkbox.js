import { jsx as _jsx } from "react/jsx-runtime";
import { useImperativeHandle, useLayoutEffect, useRef, } from "react";
/**
 * A native controlled checkbox with the mixed state. The browser gives the
 * mixed state to assistive technology. The host gives the label and the style.
 */
export function Checkbox({ indeterminate = false, ref, ...props }) {
    const input = useRef(null);
    useImperativeHandle(ref, () => input.current);
    // A click clears the DOM property, so set it again after each render.
    useLayoutEffect(() => {
        if (input.current)
            input.current.indeterminate = indeterminate;
    });
    return _jsx("input", { ...props, ref: input, type: "checkbox" });
}
//# sourceMappingURL=Checkbox.js.map