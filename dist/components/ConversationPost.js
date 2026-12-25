import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useLayoutEffect, useRef, useState, } from "react";
import { classes } from "./classes.js";
import { Icon, NetworkIcon } from "./Icon.js";
import { PostMediaGallery, } from "./PostMediaGallery.js";
const fewestLines = 3;
/** The height of the button below the text. */
const moreHeight = 26;
/**
 * Compare the text with its room. Next to the messages, the room is a size
 * container that takes the rest of the column, so a text has the button only
 * when the column would scroll without it. Elsewhere, the text has a fixed
 * number of lines.
 */
function fitText(room, text) {
    if (getComputedStyle(room).containerType !== "size")
        return { long: text.scrollHeight > text.clientHeight + 1, lines: null };
    if (text.scrollHeight <= room.clientHeight + 1)
        return { long: false, lines: null };
    const lineHeight = Number.parseFloat(getComputedStyle(text).lineHeight);
    const lines = Math.floor((room.clientHeight - moreHeight) / lineHeight);
    return { long: true, lines: Math.max(fewestLines, lines || 0) };
}
/** The text of the post: the lines that fit, and all lines on request. */
function PostText({ lessLabel, moreLabel, text, }) {
    const roomRef = useRef(null);
    const textRef = useRef(null);
    const [expanded, setExpanded] = useState(false);
    const [fit, setFit] = useState({ long: false, lines: null });
    // Measure again when the size changes: the styles or the width can come
    // after the first layout.
    useLayoutEffect(() => {
        const room = roomRef.current;
        const element = textRef.current;
        if (room === null || element === null || expanded)
            return undefined;
        const measure = () => {
            const next = fitText(room, element);
            setFit((current) => current.long === next.long && current.lines === next.lines
                ? current
                : next);
        };
        measure();
        if (typeof ResizeObserver === "undefined")
            return undefined;
        const observer = new ResizeObserver(measure);
        observer.observe(room);
        observer.observe(element);
        return () => {
            observer.disconnect();
        };
    }, [expanded, text]);
    return (_jsxs("div", { className: "od-conversation-post-copy", "data-expanded": expanded, "data-long": fit.long, ref: roomRef, style: fit.lines === null
            ? undefined
            : { "--od-conversation-post-lines": fit.lines }, children: [_jsx("p", { className: "od-conversation-post-text", ref: textRef, children: text }), fit.long ? (_jsx("button", { "aria-expanded": expanded, className: "od-conversation-post-more", onClick: () => {
                    setExpanded((value) => !value);
                }, type: "button", children: expanded ? lessLabel : moreLabel })) : null] }));
}
const noStats = [];
const noMedia = [];
/** The post at the top of a conversation. */
export function ConversationPost({ className, lessLabel = "Less", media = noMedia, moreLabel = "More", network, openLabel = "Open", playLabel = "Play video", playerRef, stats = noStats, text = "", title, url = null, when, }) {
    return (_jsxs("article", { className: classes("od-conversation-post", className), children: [_jsx(PostMediaGallery, { media: media, playLabel: playLabel, ...(playerRef === undefined ? {} : { playerRef }) }), _jsxs("div", { className: "od-conversation-post-body", children: [_jsxs("div", { className: "od-conversation-post-head", children: [_jsx(NetworkIcon, { network: network }), _jsx("strong", { className: "od-conversation-post-title", children: url === null ? (title) : (_jsx("a", { href: url, rel: "noreferrer", target: "_blank", children: title })) }), url === null ? null : (_jsx("a", { "aria-label": openLabel, className: "od-conversation-post-link", href: url, rel: "noreferrer", target: "_blank", title: openLabel, children: _jsx(Icon, { name: "external-link", size: 14 }) }))] }), when === undefined ? null : (_jsx("time", { className: "od-conversation-post-time", children: when })), text === "" ? null : (_jsx(PostText, { lessLabel: lessLabel, moreLabel: moreLabel, text: text }, text)), stats.length === 0 ? null : (_jsx("p", { className: "od-conversation-post-stats", children: stats.map((stat) => (_jsx("span", { children: stat }, stat))) }))] })] }));
}
//# sourceMappingURL=ConversationPost.js.map