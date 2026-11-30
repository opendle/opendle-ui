import { type RefObject } from "react";
import type { ApiTokenPermissions } from "./ApiTokenList.js";
import { type ApiTokenChoice } from "./apiTokenChoices.js";
import type { ApiTokenListLabels } from "./identityLabels.js";
export interface CreateTokenDialogProps {
    readonly open: boolean;
    readonly returnFocusRef: RefObject<HTMLElement | null>;
    readonly onClose: () => void;
    readonly onCreate: (name: string, role?: string, choices?: Readonly<Record<string, string>>) => Promise<string>;
    readonly permissions?: ApiTokenPermissions;
    readonly choices?: readonly ApiTokenChoice[];
    readonly errorMessage: (error: unknown) => string;
    /**
     * Show a failure outside the component, for example in a toast. With it,
     * the component shows no failure of its own.
     */
    readonly onError?: (message: string) => void;
    readonly labels: ApiTokenListLabels;
}
/** Ask for a token name, create the token, then show its secret one time. */
export declare function CreateTokenDialog({ choices, errorMessage, labels, onClose, onCreate, onError, open, permissions, returnFocusRef, }: CreateTokenDialogProps): import("react").JSX.Element;
//# sourceMappingURL=CreateTokenDialog.d.ts.map