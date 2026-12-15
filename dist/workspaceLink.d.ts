/**
 * Return an app path or URL with `workspace=<workspaceId>` in its query.
 *
 * The parameter goes after the other query parameters and before the
 * `#fragment`. A link with a `workspace` parameter stays as it is. This is
 * the same rule as `opendle.workspace_links.workspace_link` in opendle-lib.
 */
export declare function workspaceLink(path: string, workspaceId: string): string;
/** The workspace ID that a link names, or null. */
export declare function requestedWorkspace(link: string): string | null;
/** The link without its `workspace` parameter; other parts stay as they are. */
export declare function withoutWorkspace(link: string): string;
//# sourceMappingURL=workspaceLink.d.ts.map