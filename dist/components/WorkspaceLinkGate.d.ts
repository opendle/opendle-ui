import { type ReactNode } from "react";
export interface WorkspaceLinkGateProps {
    readonly children?: ReactNode;
    /** The workspace that is current for the user, or null. */
    readonly currentWorkspaceId: string | null;
    /** The IDs of all workspaces of the user. */
    readonly workspaceIds: readonly string[];
    /** Makes a workspace current. The gate waits for it. */
    readonly select: (workspaceId: string) => Promise<void>;
    /** The app address (path, query, and hash). Default: `window.location`. */
    readonly location?: string;
    /** Replaces the address. Default: `history.replaceState`. */
    readonly replace?: (path: string) => void;
    /** Shown while the workspace opens. Default: a loading indicator. */
    readonly loading?: ReactNode;
    readonly loadingLabel?: string;
    readonly title?: ReactNode;
    readonly failedTitle?: ReactNode;
    readonly continueLabel?: ReactNode;
}
/**
 * Opens an app link in the workspace that its `workspace` query parameter
 * names, then removes the parameter from the address.
 *
 * When the user is a member, the gate makes that workspace current and waits
 * before it shows its children. Otherwise it shows a no-access state with one
 * button that continues in the current workspace. Links without the
 * parameter show the children at once.
 */
export declare function WorkspaceLinkGate({ children, continueLabel, currentWorkspaceId, failedTitle, loading, loadingLabel, location, replace, select, title, workspaceIds, }: WorkspaceLinkGateProps): string | number | bigint | boolean | import("react").JSX.Element | Iterable<ReactNode> | Promise<string | number | bigint | boolean | Iterable<ReactNode> | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | import("react").ReactPortal | null | undefined> | null | undefined;
//# sourceMappingURL=WorkspaceLinkGate.d.ts.map