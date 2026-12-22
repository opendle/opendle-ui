const CHECK_MS = 60_000;
const BUILD_FILES = 'script[type="module"][src], link[rel="stylesheet"][href]';
let watching = false;
let ready = false;
let holds = 0;
function buildFiles(page) {
    return [...page.querySelectorAll(BUILD_FILES)].map((element) => element.getAttribute("src") ?? element.getAttribute("href") ?? "");
}
/**
 * Compare the entry files of the served page with the files of this page. A
 * page without a module script, for example a proxy sign-in, is not a build.
 */
async function checkForUpdate() {
    if (ready)
        return;
    try {
        const response = await fetch("/", { cache: "no-store" });
        if (!response.ok)
            return;
        const served = new DOMParser().parseFromString(await response.text(), "text/html");
        if (served.querySelector('script[type="module"][src]') === null)
            return;
        const current = new Set(buildFiles(document));
        ready = buildFiles(served).some((file) => !current.has(file));
    }
    catch {
        // The server restarts or the network is down. The next check tries again.
    }
}
/**
 * Look for a new deployed build each minute and when the page becomes
 * visible. Nothing reloads by itself: the router of the host calls
 * `loadUpdatedPage` at each page change. Returns a function that stops the
 * checks.
 */
export function watchAppUpdate() {
    const check = () => {
        if (document.visibilityState === "visible")
            void checkForUpdate();
    };
    watching = true;
    const timer = window.setInterval(check, CHECK_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
        watching = false;
        window.clearInterval(timer);
        document.removeEventListener("visibilitychange", check);
    };
}
/**
 * Keep the current build while work would be lost by a page load, for example
 * a save, an upload or background music. Returns a function that ends the
 * hold.
 */
export function holdAppUpdate() {
    let held = true;
    holds += 1;
    return () => {
        if (!held)
            return;
        held = false;
        holds -= 1;
    };
}
/**
 * Load `path` from the server when a new build is ready and nothing holds the
 * current one. `path` must differ from the current address by more than its
 * hash. Without `path`, load the current address again, for example after a
 * `popstate` event. Returns false when the host must change the page itself.
 */
export function loadUpdatedPage(path) {
    if (!ready || holds > 0)
        return false;
    if (path === undefined)
        window.location.reload();
    else
        window.location.assign(path);
    return true;
}
/**
 * Reload a page that failed when a new build is deployed: the files of the
 * old build are gone from the server.
 */
export async function recoverWithUpdate() {
    if (!watching)
        return;
    await checkForUpdate();
    loadUpdatedPage();
}
//# sourceMappingURL=appUpdate.js.map