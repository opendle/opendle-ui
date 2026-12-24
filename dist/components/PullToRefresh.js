import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useRef } from "react";
import { Icon } from "./Icon.js";
import { useMediaQuery } from "./useMediaQuery.js";
/** An installed web app has no browser reload control. */
const INSTALLED_APP = "(display-mode: standalone), (display-mode: fullscreen)";
/** The finger moves this far before the gesture starts. */
const SLOP = 8;
/** The indicator distance that reloads the page on release. */
const THRESHOLD = 64;
/** The indicator distance that the pull approaches but does not reach. */
const MAX_DISTANCE = 120;
/** The time after which a reload that has not started counts as cancelled. */
const CANCELLED_RELOAD_MS = 4000;
/** The fields that take typed text, which a reload would lose. */
const EDITABLE = [
    'input:not([type="button"], [type="checkbox"], [type="color"], [type="file"], [type="image"], [type="radio"], [type="range"], [type="reset"], [type="submit"])',
    "textarea",
    "select",
    '[contenteditable]:not([contenteditable="false"])',
].join(", ");
/** The `touch-action` values that let the browser pan vertically. */
const VERTICAL_PAN = /^(auto|manipulation)$|pan-y/;
/** The indicator distance for a finger movement: fast at first, then slower. */
function resisted(pull) {
    return MAX_DISTANCE * (1 - Math.exp(-pull / (MAX_DISTANCE * 1.2)));
}
function editing() {
    const active = document.activeElement;
    return active instanceof Element && active.matches(EDITABLE);
}
function modalOpen() {
    try {
        return document.querySelector(":modal") !== null;
    }
    catch {
        return false;
    }
}
/**
 * Whether a downward drag that starts on `target` belongs to the page: not to
 * an editable field, to a scrolled container, or to an element that handles
 * vertical touch movement itself.
 */
function pageOwnsDrag(target) {
    if (!(target instanceof Element) || target.closest(EDITABLE))
        return false;
    for (let node = target; node !== null && node !== document.body; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (!VERTICAL_PAN.test(style.touchAction))
            return false;
        if (/auto|scroll/.test(style.overflowY) && node.scrollTop > 0)
            return false;
    }
    return true;
}
function pageScrolled() {
    return (document.scrollingElement?.scrollTop ?? window.scrollY) > 0;
}
/**
 * Reloads the page when the user pulls down at the top of it. The gesture
 * works only in an installed web app, which has no browser reload control.
 * Render it one time, at the root of the application.
 */
export function PullToRefresh() {
    const installed = useMediaQuery(INSTALLED_APP);
    const indicator = useRef(null);
    // react-doctor-disable-next-line react-doctor/effect-needs-cleanup -- The cleanup clears the timer and removes each listener.
    useEffect(() => {
        const element = indicator.current;
        if (!installed || element === null)
            return;
        let phase = "idle";
        let start = null;
        let restore;
        const show = (next, distance) => {
            phase = next;
            element.dataset.phase = next;
            element.style.setProperty("--od-pull-distance", `${String(distance)}px`);
            element.style.setProperty("--od-pull-progress", String(Math.min(distance / THRESHOLD, 1)));
        };
        const reset = () => {
            start = null;
            if (phase !== "refreshing")
                show("idle", 0);
        };
        const onStart = (event) => {
            if (phase === "refreshing")
                return;
            const touch = event.touches[0];
            if (event.touches.length !== 1 ||
                touch === undefined ||
                pageScrolled() ||
                modalOpen() ||
                editing() ||
                !pageOwnsDrag(event.target)) {
                reset();
                return;
            }
            start = { x: touch.clientX, y: touch.clientY };
        };
        const onMove = (event) => {
            const touch = event.touches[0];
            if (start === null || touch === undefined)
                return;
            const dx = touch.clientX - start.x;
            const dy = touch.clientY - start.y;
            if (phase === "idle" && Math.max(Math.abs(dx), Math.abs(dy)) < 4)
                return;
            if (event.touches.length !== 1 ||
                event.defaultPrevented ||
                (phase === "idle" && (dy <= 0 || Math.abs(dx) > dy || pageScrolled()))) {
                reset();
                return;
            }
            // At the top of the page, a downward drag only moves the page past its
            // edge. Keep the page still and move the indicator.
            if (event.cancelable)
                event.preventDefault();
            const distance = resisted(Math.max(dy - SLOP, 0));
            const ready = distance >= THRESHOLD;
            if (ready && phase !== "ready" && "vibrate" in navigator) {
                navigator.vibrate(8);
            }
            show(ready ? "ready" : "pull", distance);
        };
        const onEnd = () => {
            if (phase === "ready") {
                start = null;
                show("refreshing", THRESHOLD);
                window.location.reload();
                // The page stays when the user cancels a prompt to leave it.
                restore = window.setTimeout(() => {
                    show("idle", 0);
                }, CANCELLED_RELOAD_MS);
                return;
            }
            reset();
        };
        const listen = { capture: true, passive: true };
        window.addEventListener("touchstart", onStart, listen);
        // The move listener must be able to stop the native scroll of the pull.
        // react-doctor-disable-next-line client-passive-event-listeners, react-doctor/client-passive-event-listeners
        window.addEventListener("touchmove", onMove, { passive: false });
        window.addEventListener("touchend", onEnd, listen);
        window.addEventListener("touchcancel", reset, listen);
        return () => {
            window.clearTimeout(restore);
            window.removeEventListener("touchstart", onStart, listen);
            window.removeEventListener("touchmove", onMove);
            window.removeEventListener("touchend", onEnd, listen);
            window.removeEventListener("touchcancel", reset, listen);
        };
    }, [installed]);
    if (!installed)
        return null;
    return (_jsx("div", { ref: indicator, "aria-hidden": "true", className: "od-pull-refresh", "data-phase": "idle", children: _jsx("span", { className: "od-pull-refresh-mark", children: _jsx(Icon, { name: "refresh", size: 20 }) }) }));
}
//# sourceMappingURL=PullToRefresh.js.map