/**
 * Look for a new deployed build each minute and when the page becomes
 * visible. Nothing reloads by itself: the router of the host calls
 * `loadUpdatedPage` at each page change. Returns a function that stops the
 * checks.
 */
export declare function watchAppUpdate(): () => void;
/**
 * Keep the current build while work would be lost by a page load, for example
 * a save, an upload or background music. Returns a function that ends the
 * hold.
 */
export declare function holdAppUpdate(): () => void;
/**
 * Load `path` from the server when a new build is ready and nothing holds the
 * current one. `path` must differ from the current address by more than its
 * hash. Without `path`, load the current address again, for example after a
 * `popstate` event. Returns false when the host must change the page itself.
 */
export declare function loadUpdatedPage(path?: string): boolean;
/**
 * Reload a page that failed when a new build is deployed: the files of the
 * old build are gone from the server.
 */
export declare function recoverWithUpdate(): Promise<void>;
//# sourceMappingURL=appUpdate.d.ts.map