import {
  useCallback,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";

import { classes } from "./classes.js";

export interface InlineEditableTextProps {
  readonly value: string;
  /** Store the new text. A rejection keeps the editor open. */
  readonly onSave: (value: string) => Promise<void>;
  /** The accessible name of the edit action and of the input. */
  readonly label: string;
  readonly maxLength?: number;
  readonly className?: string;
  /** Render plain text without inline editing. */
  readonly disabled?: boolean;
  /** Shown in muted text when `value` is empty, and as the input placeholder. */
  readonly placeholder?: string;
  /** Allow saving an empty string instead of cancelling. */
  readonly allowEmpty?: boolean;
  /** Save changed text when the input loses focus. Defaults to `true`. */
  readonly saveOnBlur?: boolean;
  /**
   * Open the editor on a single touch tap. Defaults to `true`; set `false`
   * inside controls where a single tap selects an item.
   */
  readonly editOnSingleTap?: boolean;
  /** Called on a single click that does not open the editor. */
  readonly onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
}

/**
 * Text that the user edits in place. A double click, a tap or keyboard
 * activation starts the edit. Enter or blur saves and Escape cancels.
 */
export function InlineEditableText({
  allowEmpty = false,
  className,
  disabled = false,
  editOnSingleTap = true,
  label,
  maxLength,
  onClick,
  onSave,
  placeholder,
  saveOnBlur = true,
  value,
}: InlineEditableTextProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const cancelingRef = useRef(false);
  const savingRef = useRef(false);

  const focusInput = useCallback((input: HTMLInputElement | null) => {
    if (input === null) return;
    input.focus();
    input.select();
  }, []);
  const focusButton = useCallback((button: HTMLButtonElement | null) => {
    buttonRef.current = button;
    if (button !== null && restoreFocus.current) {
      restoreFocus.current = false;
      button.focus();
    }
  }, []);

  const stop = useCallback((shouldRestoreFocus = true) => {
    restoreFocus.current = shouldRestoreFocus;
    setDraft(null);
  }, []);

  const save = useCallback(
    async (shouldRestoreFocus = true) => {
      if (savingRef.current) return;
      const next = (draft ?? "").trim();
      if ((!allowEmpty && next === "") || next === value) {
        stop(shouldRestoreFocus);
        return;
      }
      savingRef.current = true;
      setPending(true);
      try {
        await onSave(next);
        stop(shouldRestoreFocus);
      } catch {
        // The host shows the failure. The editor stays open for a new attempt.
      } finally {
        savingRef.current = false;
        setPending(false);
      }
    },
    [allowEmpty, draft, onSave, stop, value],
  );

  if (disabled) {
    return (
      <span className={classes("od-inline-editable-static", className)}>
        {value}
      </span>
    );
  }

  const isEmpty = value === "" && placeholder !== undefined;

  if (draft === null) {
    return (
      <button
        aria-label={label}
        className={classes("od-inline-editable", className)}
        data-empty={isEmpty || undefined}
        onClick={(event: MouseEvent<HTMLButtonElement>) => {
          const pointer = event.nativeEvent;
          const isTouch =
            pointer instanceof PointerEvent && pointer.pointerType === "touch";
          if (event.detail === 0 || (isTouch && editOnSingleTap)) {
            cancelingRef.current = false;
            setDraft(value);
            return;
          }
          onClick?.(event);
        }}
        onDoubleClick={(event) => {
          event.stopPropagation();
          cancelingRef.current = false;
          setDraft(value);
        }}
        ref={focusButton}
        title={label}
        type="button"
      >
        {isEmpty ? placeholder : value}
      </button>
    );
  }
  return (
    <input
      aria-label={label}
      className={classes("od-inline-editable-input", className)}
      data-pending={pending || undefined}
      readOnly={pending}
      maxLength={maxLength}
      onBlur={() => {
        if (cancelingRef.current) {
          cancelingRef.current = false;
          return;
        }
        if (pending || savingRef.current) return;
        if (saveOnBlur) {
          void save(false);
        } else {
          setDraft(null);
        }
      }}
      onChange={(event) => {
        setDraft(event.currentTarget.value);
      }}
      onClick={(event) => {
        event.stopPropagation();
      }}
      onDoubleClick={(event) => {
        event.stopPropagation();
      }}
      onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter") {
          event.preventDefault();
          void save(true);
        }
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          cancelingRef.current = true;
          stop(true);
        }
      }}
      onMouseDown={(event) => {
        event.stopPropagation();
      }}
      placeholder={placeholder}
      ref={focusInput}
      size={Math.max(
        (draft !== "" ? draft : (placeholder ?? "")).length + 1,
        6,
      )}
      value={draft}
    />
  );
}
