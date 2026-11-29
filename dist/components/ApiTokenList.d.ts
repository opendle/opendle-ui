import { type ApiTokenListLabels } from "./identityLabels.js";
import type { RadioGroupOption } from "./RadioGroup.js";
export interface ApiTokenItem {
    readonly id: string;
    readonly name: string;
    readonly createdAt: string;
    readonly expiresAt?: string | null;
    readonly role?: string;
    readonly roleDetail?: string;
}
export interface ApiTokenPermissions {
    readonly defaultRole: string;
    readonly roles: readonly RadioGroupOption[];
    readonly onChange: (id: string, role: string) => Promise<void>;
}
export interface ApiTokenListProps {
    readonly items: readonly ApiTokenItem[];
    /** Create a token and resolve with its secret. The secret shows one time. */
    readonly onCreate: (name: string, role?: string) => Promise<string>;
    readonly onRename?: (id: string, name: string) => Promise<void>;
    readonly permissions?: ApiTokenPermissions;
    readonly onRevoke: (id: string) => Promise<void>;
    readonly errorMessage: (error: unknown) => string;
    /**
     * Show a failure outside the component, for example in a toast. With it,
     * the component shows no failure of its own.
     */
    readonly onError?: (message: string) => void;
    readonly labels?: ApiTokenListLabels;
}
/** The API tokens of one account, with create, reveal-once and revoke. */
export declare function ApiTokenList({ errorMessage, items, labels, onCreate, onError, onRename, onRevoke, permissions, }: ApiTokenListProps): import("react").JSX.Element;
//# sourceMappingURL=ApiTokenList.d.ts.map