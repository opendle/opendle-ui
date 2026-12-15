/**
 * Keep the current page (path and query) before the browser leaves for an
 * external sign-in. `restoreReturnPage` opens it again after the return.
 */
export declare function saveReturnPage(key?: string): void;
/**
 * Open the page that `saveReturnPage` kept, with `history.replaceState`, and
 * forget it. The hash of the return address stays. Only a local path opens.
 * Returns that path, or null.
 */
export declare function restoreReturnPage(key?: string): string | null;
//# sourceMappingURL=returnPage.d.ts.map