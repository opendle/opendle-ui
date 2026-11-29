import { type RefObject } from "react";
export interface SecretRevealDialogProps {
    readonly title: string;
    readonly secret: string;
    readonly secretLabel: string;
    readonly description?: string;
    readonly copyLabel?: string;
    readonly copiedLabel?: string;
    readonly doneLabel?: string;
    readonly onClose: () => void;
    readonly returnFocusRef?: RefObject<HTMLElement | null>;
}
/** Mount the dialog when a credential is ready. Clear the credential on close. */
export declare function SecretRevealDialog(props: SecretRevealDialogProps): import("react").JSX.Element;
//# sourceMappingURL=SecretRevealDialog.d.ts.map