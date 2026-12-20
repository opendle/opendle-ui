import { type ReactNode } from "react";
import { type ButtonVariant } from "./Button.js";
import { type DialogSize } from "./Dialog.js";
export interface FormDialogProps {
    readonly open: boolean;
    readonly title: ReactNode;
    readonly description?: ReactNode;
    /** The fields of the form. Give the first one `data-dialog-initial-focus`. */
    readonly children: ReactNode;
    readonly submitLabel: ReactNode;
    readonly submitVariant?: ButtonVariant;
    readonly cancelLabel?: ReactNode;
    readonly submitDisabled?: boolean;
    readonly size?: DialogSize;
    readonly className?: string;
    /** The dialog closes when the work succeeds. */
    readonly onSubmit: () => Promise<void>;
    readonly onClose: () => void;
    /** The message of a failure. It shows in the dialog. */
    readonly errorMessage: (error: unknown) => string | null;
}
/**
 * A modal with one small form: the fields, a failure message, Cancel and a
 * submit button with a pending state. Its default size is `narrow`.
 */
export declare function FormDialog({ cancelLabel, children, className, description, errorMessage, onClose, onSubmit, open, size, submitDisabled, submitLabel, submitVariant, title, }: FormDialogProps): import("react").JSX.Element;
//# sourceMappingURL=FormDialog.d.ts.map