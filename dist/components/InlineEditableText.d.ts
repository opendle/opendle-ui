import { type MouseEvent } from "react";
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
export declare function InlineEditableText({ allowEmpty, className, disabled, editOnSingleTap, label, maxLength, onClick, onSave, placeholder, saveOnBlur, value, }: InlineEditableTextProps): import("react").JSX.Element;
//# sourceMappingURL=InlineEditableText.d.ts.map