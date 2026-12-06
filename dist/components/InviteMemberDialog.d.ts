import { type InviteMemberDialogLabels } from "./memberLabels.js";
import { type RadioGroupOption } from "./RadioGroup.js";
export interface InviteMemberDialogProps {
    readonly open: boolean;
    readonly title: string;
    readonly roles: readonly RadioGroupOption[];
    readonly defaultRole: string;
    /**
     * Create or send the invitation. Return a copyable link to show it once
     * before closing, or return void/null to close immediately.
     */
    readonly onInvite: (email: string, role: string) => Promise<string | null> | Promise<void>;
    readonly onClose: () => void;
    readonly errorMessage: (error: unknown) => string;
    readonly labels?: Partial<InviteMemberDialogLabels>;
    readonly className?: string;
}
/** Invite a member by email address and role, optionally revealing a one-time link. */
export declare function InviteMemberDialog({ className, defaultRole, errorMessage, labels: partialLabels, onClose, onInvite, open, roles, title, }: InviteMemberDialogProps): import("react").JSX.Element;
//# sourceMappingURL=InviteMemberDialog.d.ts.map