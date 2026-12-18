import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type ChangeEventHandler,
  type InputHTMLAttributes,
  type Ref,
} from "react";

export interface CheckboxProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "checked" | "children" | "defaultChecked" | "onChange" | "type"
> {
  readonly checked: boolean;
  /** Show the mixed state, for example when some items of a group are selected. */
  readonly indeterminate?: boolean;
  readonly onChange: ChangeEventHandler<HTMLInputElement>;
  readonly ref?: Ref<HTMLInputElement>;
}

/**
 * A native controlled checkbox with the mixed state. The browser gives the
 * mixed state to assistive technology. The host gives the label and the style.
 */
export function Checkbox({
  indeterminate = false,
  ref,
  ...props
}: CheckboxProps) {
  const input = useRef<HTMLInputElement | null>(null);
  useImperativeHandle<HTMLInputElement | null, HTMLInputElement | null>(
    ref,
    () => input.current,
  );
  // A click clears the DOM property, so set it again after each render.
  useLayoutEffect(() => {
    if (input.current) input.current.indeterminate = indeterminate;
  });
  return <input {...props} ref={input} type="checkbox" />;
}
