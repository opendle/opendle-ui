import { type ReactNode } from "react";
import { type ApiTokenListLabels } from "./identityLabels.js";
import type { RadioGroupOption } from "./RadioGroup.js";
import { type SectionHelp } from "./Section.js";
import { type ApiTokenChoice } from "./apiTokenChoices.js";
export interface ApiTokenItem {
    readonly id: string;
    readonly name: string;
    readonly createdAt: string;
    readonly expiresAt?: string | null;
    readonly role?: string;
    readonly roleDetail?: string;
    /** The value of each `ApiTokenChoice`, by its ID. */
    readonly choices?: Readonly<Record<string, string>>;
    /** The last use: `null` before the first use. Omit it to hide the use. */
    readonly lastUsedAt?: string | null;
}
export interface ApiTokenPermissions {
    readonly defaultRole: string;
    readonly roles: readonly RadioGroupOption[];
    readonly onChange: (id: string, role: string) => Promise<void>;
}
export interface ApiTokenListProps {
    readonly items: readonly ApiTokenItem[];
    /**
     * Create a token and resolve with its secret. The secret shows one time.
     * Without it, the list has no create button.
     */
    readonly onCreate?: (name: string, role?: string, choices?: Readonly<Record<string, string>>) => Promise<string>;
    readonly onRename?: (id: string, name: string) => Promise<void>;
    readonly permissions?: ApiTokenPermissions;
    /** More settings of each token, after the role. */
    readonly choices?: readonly ApiTokenChoice[];
    /** Revoke a token. Without it, the rows have no revoke button. */
    readonly onRevoke?: (id: string) => Promise<void>;
    readonly errorMessage: (error: unknown) => string;
    /**
     * Show a failure outside the component, for example in a toast. With it,
     * the component shows no failure of its own.
     */
    readonly onError?: (message: string) => void;
    readonly labels?: ApiTokenListLabels;
    /** Show a loading sign in place of the rows and of the empty text. */
    readonly loading?: boolean;
    /** The icon of each row. The default is a key. */
    readonly itemIcon?: ReactNode;
    readonly help?: SectionHelp;
}
/** The API tokens of one account, with create, reveal-once and revoke. */
export declare function ApiTokenList({ choices, errorMessage, help, itemIcon, items, labels, loading, onCreate, onError, onRename, onRevoke, permissions, }: ApiTokenListProps): import("react").JSX.Element;
//# sourceMappingURL=ApiTokenList.d.ts.map