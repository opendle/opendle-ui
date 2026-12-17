const COARSE_POINTER = "(any-pointer: coarse)";
const ZOOM_LOCK_ATTRIBUTE = "data-od-zoom-lock";
const GESTURE_EVENTS = ["gesturestart", "gesturechange"];
function hasCoarsePointer() {
    return (typeof window.matchMedia === "function" &&
        window.matchMedia(COARSE_POINTER).matches);
}
/**
 * Lock page zoom on mobile browsers while keeping desktop zoom unchanged.
 *
 * Sets `data-od-zoom-lock="true"` on the root element so the style sheet stops
 * double-tap and pinch zoom while keeping horizontal and vertical scrolling.
 * On WebKit touch devices, it also cancels `gesturestart` and `gesturechange`
 * because iOS Safari ignores `user-scalable=no` and `touch-action` for page
 * pinch zoom. Pair with `minimum-scale=1.0, maximum-scale=1.0, user-scalable=no`
 * on the viewport meta element to stop iOS input auto-zoom as well.
 *
 * Returns a function that removes the lock and its listeners.
 */
export function lockMobileZoom() {
    if (typeof window === "undefined" || typeof document === "undefined") {
        return () => undefined;
    }
    const root = document.documentElement;
    root.setAttribute(ZOOM_LOCK_ATTRIBUTE, "true");
    const blockGesture = (event) => {
        if (hasCoarsePointer() && event.cancelable) {
            event.preventDefault();
        }
    };
    for (const name of GESTURE_EVENTS) {
        document.addEventListener(name, blockGesture, { passive: false });
    }
    return () => {
        root.removeAttribute(ZOOM_LOCK_ATTRIBUTE);
        for (const name of GESTURE_EVENTS) {
            document.removeEventListener(name, blockGesture);
        }
    };
}
//# sourceMappingURL=mobileZoom.js.map