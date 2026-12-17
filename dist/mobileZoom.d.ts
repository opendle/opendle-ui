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
export declare function lockMobileZoom(): () => void;
//# sourceMappingURL=mobileZoom.d.ts.map