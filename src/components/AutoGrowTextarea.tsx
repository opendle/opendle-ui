import { useCallback, useLayoutEffect, useRef } from "react";
import type {
  InputEvent as ReactInputEvent,
  Ref,
  TextareaHTMLAttributes,
} from "react";

export interface AutoGrowTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** The height at which the text scrolls. `null` grows with all the text. */
  readonly maxHeight?: number | null;
  readonly ref?: Ref<HTMLTextAreaElement>;
}

function resizeTextarea(
  textarea: HTMLTextAreaElement | null,
  maxHeight: number | null,
) {
  if (!textarea) return;
  const limit = maxHeight ?? Number.POSITIVE_INFINITY;
  textarea.style.height = "auto";
  // scrollHeight includes padding but excludes the border.
  const border = textarea.offsetHeight - textarea.clientHeight;
  const height = textarea.scrollHeight + border;
  textarea.style.height = `${String(Math.min(height, limit))}px`;
  textarea.style.overflowY = height > limit ? "auto" : "hidden";
}

export function AutoGrowTextarea({
  maxHeight = 240,
  onInput,
  rows = 2,
  className,
  style,
  value,
  defaultValue,
  ref,
  ...props
}: AutoGrowTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const setRefs = useCallback(
    (textarea: HTMLTextAreaElement | null) => {
      textareaRef.current = textarea;
      if (typeof ref === "function") ref(textarea);
      else if (ref) ref.current = textarea;
    },
    [ref],
  );

  useLayoutEffect(() => {
    resizeTextarea(textareaRef.current, maxHeight);
  }, [defaultValue, maxHeight, value]);

  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea || typeof ResizeObserver === "undefined") return;
    let observedWidth = textarea.getBoundingClientRect().width;
    let frame = 0;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry || entry.contentRect.width === observedWidth) return;
      observedWidth = entry.contentRect.width;
      // A height change inside the callback starts a ResizeObserver loop
      // error. Resize in the next frame instead.
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        resizeTextarea(textarea, maxHeight);
      });
    });
    observer.observe(textarea);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [maxHeight]);

  function resizeForContent(event: ReactInputEvent<HTMLTextAreaElement>) {
    resizeTextarea(event.currentTarget, maxHeight);
    onInput?.(event);
  }

  return (
    <textarea
      {...props}
      className={["od-auto-grow-textarea", className].filter(Boolean).join(" ")}
      ref={setRefs}
      rows={rows}
      value={value}
      defaultValue={defaultValue}
      onInput={resizeForContent}
      style={{
        ...style,
        height: "auto",
        minHeight: 0,
        maxHeight: maxHeight ?? undefined,
        overflowY: "hidden",
        resize: "none",
      }}
    />
  );
}
