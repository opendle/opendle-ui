import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useImperativeHandle, useRef, useState, } from "react";
import { Button } from "./Button.js";
import { Icon } from "./Icon.js";
/** A video can start at a time: a file always, a player if it has a parameter. */
export function canPlayFrom(media) {
    return (media.type === "video" ||
        (media.type === "embed" && media.startParameter !== undefined));
}
/** The media of a post, one at a time. A video plays in its place. */
export function PostMediaGallery({ media, playLabel, playerRef, }) {
    const [index, setIndex] = useState(0);
    const [start, setStart] = useState(null);
    useImperativeHandle(playerRef, () => ({
        playFrom: (seconds) => {
            const target = media.findIndex(canPlayFrom);
            if (target === -1)
                return;
            setIndex(target);
            setStart((current) => ({
                seconds,
                request: (current?.request ?? 0) + 1,
            }));
        },
    }), [media]);
    const show = (next) => {
        setStart(null);
        setIndex(next);
    };
    const shown = media[index] ?? media[0];
    if (shown === undefined)
        return null;
    return (_jsxs("div", { className: "od-post-detail-gallery", children: [_jsx(MediaTile, { media: shown, playLabel: playLabel, start: start }, shown.src), media.length < 2 ? null : (_jsxs("div", { className: "od-post-detail-gallery-controls", "aria-label": "Media", children: [_jsx(Button, { variant: "quiet", "aria-label": "Previous image", disabled: index === 0, onClick: () => {
                            show(index - 1);
                        }, children: _jsx(Icon, { name: "chevron-left", size: 16 }) }), _jsxs("output", { children: [index + 1, " / ", media.length] }), _jsx(Button, { variant: "quiet", "aria-label": "Next image", disabled: index >= media.length - 1, onClick: () => {
                            show(index + 1);
                        }, children: _jsx(Icon, { name: "chevron-right", size: 16 }) })] }))] }));
}
/** The address of an embedded player, with the second that it starts at. */
function embedSource(media, start) {
    if (start === null || media.startParameter === undefined)
        return media.src;
    const url = new URL(media.src);
    url.searchParams.set(media.startParameter, String(start.seconds));
    return url.href;
}
function MediaTile({ media, playLabel, start }) {
    const [pressed, setPressed] = useState(false);
    const playing = pressed || start !== null;
    const frameRef = useRef(null);
    const videoRef = useRef(null);
    useEffect(() => {
        if (start === null)
            return;
        // Above the messages, the video can be out of view.
        frameRef.current?.scrollIntoView({ block: "nearest" });
        const video = videoRef.current;
        if (video === null)
            return;
        video.currentTime = start.seconds;
        // The browser can refuse to play. The controls stay.
        video.play().catch(() => undefined);
    }, [start]);
    // The proportions of the picture or the video, when it is loaded.
    const [measured, setMeasured] = useState(null);
    const measure = (width, height) => {
        if (width > 0 && height > 0)
            setMeasured(width / height);
    };
    const measureImage = (event) => {
        const { naturalHeight, naturalWidth } = event.currentTarget;
        measure(naturalWidth, naturalHeight);
    };
    const measureVideo = (event) => {
        const { videoHeight, videoWidth } = event.currentTarget;
        measure(videoWidth, videoHeight);
    };
    const ratio = playing && media.ratio !== undefined ? media.ratio : (measured ?? 16 / 9);
    const frame = {
        className: "od-post-detail-media",
        // A wide picture or video gets a wider column than a tall one.
        "data-wide": measured !== null && measured > 1,
        style: { "--od-post-media-ratio": ratio },
    };
    if (media.type === "image") {
        return (_jsx("div", { ...frame, children: _jsx("img", { alt: media.alt ?? "", onLoad: measureImage, src: media.src }) }));
    }
    if (playing) {
        return (_jsx("div", { ...frame, "data-card": media.ratio !== undefined, "data-playing": "true", ref: frameRef, children: media.type === "embed" ? (_jsx("iframe", { allow: "autoplay; encrypted-media; fullscreen; picture-in-picture", referrerPolicy: "strict-origin-when-cross-origin", sandbox: "allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation allow-same-origin allow-scripts", src: embedSource(media, start), title: playLabel }, start?.request ?? 0)) : (_jsx("video", { "aria-label": playLabel, autoPlay: true, controls: true, onLoadedMetadata: measureVideo, playsInline: true, ref: videoRef, ...(media.poster ? { poster: media.poster } : {}), src: media.src })) }));
    }
    return (_jsxs("div", { ...frame, children: [media.poster ? (_jsx("img", { alt: "", onLoad: measureImage, src: media.poster })) : media.type === "embed" ? null : (_jsx("video", { "aria-label": playLabel, muted: true, onLoadedMetadata: measureVideo, playsInline: true, preload: "metadata", src: media.src })), _jsx("button", { "aria-label": playLabel, className: "od-post-detail-play", onClick: () => {
                    setPressed(true);
                }, title: playLabel, type: "button", children: _jsx(Icon, { name: "play" }) }), media.duration ? (_jsx("span", { className: "od-post-detail-duration", children: media.duration })) : null] }));
}
//# sourceMappingURL=PostMediaGallery.js.map