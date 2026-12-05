import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffectEvent, useId, useLayoutEffect, useRef, useState, } from "react";
import { Icon } from "./Icon.js";
import { IconButton } from "./IconButton.js";
const kinds = ["image", "pdf", "video"];
function isBackdropClick(dialog, event) {
    if (event.target !== dialog)
        return false;
    const bounds = dialog.getBoundingClientRect();
    return (event.clientX < bounds.left ||
        event.clientX > bounds.right ||
        event.clientY < bounds.top ||
        event.clientY > bounds.bottom);
}
function restoreFocus(trigger) {
    if (!trigger?.isConnected)
        return;
    const apply = () => {
        const active = document.activeElement;
        if (active instanceof HTMLElement && active.closest("dialog[open]"))
            return;
        if (trigger.isConnected)
            trigger.focus({ preventScroll: true });
    };
    if (typeof requestAnimationFrame === "function")
        requestAnimationFrame(apply);
    else
        apply();
}
function assertMediaKind(kind) {
    if (!kinds.includes(kind)) {
        throw new TypeError("MediaLightbox accepts only image, PDF or video media.");
    }
}
/** A blob URL or a path on the host origin. Never a remote or script URL. */
function isHostSource(source) {
    if (source.startsWith("blob:"))
        return source.length > 5;
    return /^\/(?![/\\])/.test(source);
}
/** Inputs and media players use the arrow keys themselves. */
function ownsArrowKeys(target) {
    return (target instanceof HTMLElement &&
        target.closest("input, textarea, select, video, audio, [contenteditable]") !== null);
}
function sameBox(a, b) {
    return (a === b ||
        (a !== null &&
            b !== null &&
            a.left === b.left &&
            a.top === b.top &&
            a.width === b.width &&
            a.height === b.height));
}
/** The box of the picture that `object-fit: contain` shows in the media element. */
function pictureBox(media) {
    const naturalWidth = media instanceof HTMLVideoElement ? media.videoWidth : media.naturalWidth;
    const naturalHeight = media instanceof HTMLVideoElement ? media.videoHeight : media.naturalHeight;
    const boxWidth = media.clientWidth;
    const boxHeight = media.clientHeight;
    if (!naturalWidth || !naturalHeight || !boxWidth || !boxHeight)
        return null;
    const scale = Math.min(boxWidth / naturalWidth, boxHeight / naturalHeight);
    const width = naturalWidth * scale;
    const height = naturalHeight * scale;
    return {
        left: media.offsetLeft + (boxWidth - width) / 2,
        top: media.offsetTop + (boxHeight - height) / 2,
        width,
        height,
    };
}
/** Follow the picture box of the media in `stage` while `active`. */
function usePictureBox(stageRef, active, source) {
    const [box, setBox] = useState(null);
    useLayoutEffect(() => {
        const stage = stageRef.current;
        if (!active || !stage)
            return;
        const media = stage.querySelector(":scope > img, :scope > video");
        if (!media)
            return;
        let frame = 0;
        const measure = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                const next = pictureBox(media);
                setBox((current) => (sameBox(current, next) ? current : next));
            });
        };
        measure();
        media.addEventListener("load", measure);
        media.addEventListener("loadedmetadata", measure);
        const observer = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
        observer?.observe(media);
        return () => {
            cancelAnimationFrame(frame);
            media.removeEventListener("load", measure);
            media.removeEventListener("loadedmetadata", measure);
            observer?.disconnect();
            setBox(null);
        };
    }, [active, source, stageRef]);
    return box;
}
function overlayStyle(box) {
    return {
        left: `${String(box.left)}px`,
        top: `${String(box.top)}px`,
        width: `${String(box.width)}px`,
        height: `${String(box.height)}px`,
    };
}
/** A controlled modal preview of one host-owned image, video or PDF. */
export function MediaLightbox({ aside, asideLabel, className, composer, details, footer, stageOverlay, videoRef, imageAlt, kind, onClose, onNext, onPrevious, open, poster, source, title, ...props }) {
    const titleId = useId();
    const dialogRef = useRef(null);
    const headingRef = useRef(null);
    const triggerRef = useRef(null);
    const stageRef = useRef(null);
    const wasOpenRef = useRef(false);
    const overlayBox = usePictureBox(stageRef, open && stageOverlay !== undefined && kind !== "pdf", source);
    const requestClose = useCallback(() => {
        onClose();
    }, [onClose]);
    useLayoutEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog)
            return;
        if (open) {
            if (!wasOpenRef.current) {
                const active = document.activeElement;
                triggerRef.current = active instanceof HTMLElement ? active : null;
            }
            if (!dialog.open) {
                if (typeof dialog.showModal === "function")
                    dialog.showModal();
                else
                    dialog.setAttribute("open", "");
            }
            if (!wasOpenRef.current)
                headingRef.current?.querySelector("button")?.focus();
        }
        else if (wasOpenRef.current) {
            if (dialog.open) {
                if (typeof dialog.close === "function")
                    dialog.close();
                else
                    dialog.removeAttribute("open");
            }
            restoreFocus(triggerRef.current);
        }
        wasOpenRef.current = open;
    }, [open]);
    useLayoutEffect(() => () => {
        const dialog = dialogRef.current;
        if (dialog?.open) {
            if (typeof dialog.close === "function")
                dialog.close();
            else
                dialog.removeAttribute("open");
        }
        restoreFocus(triggerRef.current);
    }, []);
    useLayoutEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog)
            return;
        const handleClick = (event) => {
            if (isBackdropClick(dialog, event))
                requestClose();
        };
        dialog.addEventListener("click", handleClick);
        return () => {
            dialog.removeEventListener("click", handleClick);
        };
    }, [requestClose]);
    const moveWith = useEffectEvent((key) => {
        const move = key === "ArrowLeft" ? onPrevious : key === "ArrowRight" ? onNext : null;
        move?.();
        return move !== null && move !== undefined;
    });
    useLayoutEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog)
            return;
        const handleKeyDown = (event) => {
            if (event.defaultPrevented || event.altKey || event.ctrlKey)
                return;
            if (event.metaKey || event.target === null)
                return;
            if (ownsArrowKeys(event.target))
                return;
            if (moveWith(event.key))
                event.preventDefault();
        };
        dialog.addEventListener("keydown", handleKeyDown);
        return () => {
            dialog.removeEventListener("keydown", handleKeyDown);
        };
    }, []);
    // The last item has no next button: keep the focus, and so the arrow keys,
    // in the preview when the focused button goes away.
    const canMoveBack = onPrevious !== undefined;
    const canMoveOn = onNext !== undefined;
    useLayoutEffect(() => {
        const dialog = dialogRef.current;
        if (!open || !dialog?.open)
            return;
        if (dialog.contains(document.activeElement))
            return;
        headingRef.current?.querySelector("button")?.focus();
    }, [open, source, canMoveBack, canMoveOn]);
    assertMediaKind(kind);
    if (!isHostSource(source)) {
        throw new TypeError("MediaLightbox accepts only a host-owned blob URL or a same-origin path.");
    }
    if (poster !== undefined && !isHostSource(poster)) {
        throw new TypeError("A video poster must be a host-owned blob URL or a same-origin path.");
    }
    if (title.trim() === "") {
        throw new TypeError("A media preview must have a name.");
    }
    if (kind === "image" && (!imageAlt || imageAlt.trim() === "")) {
        throw new TypeError("An image preview must have alternative text.");
    }
    return (_jsx("dialog", { ...props, "aria-labelledby": titleId, className: ["od-media-lightbox", className].filter(Boolean).join(" "), onCancel: (event) => {
            event.preventDefault();
            requestClose();
        }, ref: dialogRef, children: open ? (_jsxs(_Fragment, { children: [_jsxs("header", { className: "od-media-lightbox-heading", ref: headingRef, children: [_jsxs("div", { className: "od-media-lightbox-title", children: [_jsx("strong", { id: titleId, children: title }), details === undefined ? null : (_jsx("div", { className: "od-media-lightbox-details", children: details }))] }), _jsx(IconButton, { className: "od-media-lightbox-close", icon: _jsx(Icon, { name: "close", size: 18 }), label: "Close preview", onClick: requestClose })] }), _jsxs("div", { className: "od-media-lightbox-body", "data-aside": aside === undefined ? undefined : "true", children: [_jsxs("div", { className: "od-media-lightbox-stage", "data-kind": kind, ref: stageRef, children: [kind === "image" ? (_jsx("img", { alt: imageAlt, src: source }, source)) : kind === "video" ? (_jsx("video", { "aria-label": title, autoPlay: true, controls: true, playsInline: true, poster: poster, preload: "metadata", ref: videoRef, src: source }, source)) : (_jsx("iframe", { "aria-label": `Preview ${title}`, referrerPolicy: "no-referrer", sandbox: "", src: source, title: title }, source)), stageOverlay !== undefined && overlayBox ? (_jsx("div", { className: "od-media-lightbox-overlay", style: overlayStyle(overlayBox), children: stageOverlay })) : null, onPrevious ? (_jsx(IconButton, { className: "od-media-lightbox-move", "data-direction": "previous", icon: _jsx(Icon, { name: "chevron-left", size: 22 }), label: "Previous", onClick: onPrevious })) : null, onNext ? (_jsx(IconButton, { className: "od-media-lightbox-move", "data-direction": "next", icon: _jsx(Icon, { name: "chevron-right", size: 22 }), label: "Next", onClick: onNext })) : null] }), aside === undefined ? null : (_jsx("aside", { "aria-label": asideLabel, className: "od-media-lightbox-aside", children: aside }))] }), footer === undefined ? null : (_jsx("div", { className: "od-media-lightbox-footer", children: footer })), composer === undefined ? null : (_jsx("div", { className: "od-media-lightbox-composer", children: composer }))] })) : null }));
}
//# sourceMappingURL=MediaLightbox.js.map