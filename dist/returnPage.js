const DEFAULT_KEY = "opendle.returnPage";
/**
 * Keep the current page (path and query) before the browser leaves for an
 * external sign-in. `restoreReturnPage` opens it again after the return.
 */
export function saveReturnPage(key = DEFAULT_KEY) {
    const { pathname, search } = window.location;
    try {
        window.sessionStorage.setItem(key, pathname + search);
    }
    catch {
        // Without storage, the return opens the default page of the host.
    }
}
/**
 * Open the page that `saveReturnPage` kept, with `history.replaceState`, and
 * forget it. The hash of the return address stays. Only a local path opens.
 * Returns that path, or null.
 */
export function restoreReturnPage(key = DEFAULT_KEY) {
    let page;
    try {
        page = window.sessionStorage.getItem(key);
        window.sessionStorage.removeItem(key);
    }
    catch {
        return null;
    }
    if (page === null ||
        !page.startsWith("/") ||
        page.startsWith("//") ||
        page.startsWith("/\\")) {
        return null;
    }
    window.history.replaceState(window.history.state, "", page + window.location.hash);
    return page;
}
//# sourceMappingURL=returnPage.js.map