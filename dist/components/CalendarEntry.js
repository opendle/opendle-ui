import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef } from "react";
import { calendarBoardLabels, calendarItemState, urgentState, } from "./calendarItems.js";
import { classes } from "./classes.js";
import { Icon, NetworkIcon } from "./Icon.js";
import { RelativeTime } from "./RelativeTime.js";
/** One mark per kind of follow-up, with its count and its most urgent state. */
function followUpMarks(item) {
    // A cancelled comment or like does not count.
    const states = {
        comment: [],
        like: [],
    };
    for (const followUp of item.followUps ?? []) {
        if (followUp.state !== "cancelled")
            states[followUp.kind].push(followUp.state);
    }
    return ["comment", "like"].flatMap((kind) => states[kind].length === 0
        ? []
        : [
            {
                kind,
                count: states[kind].length,
                state: urgentState(states[kind]),
            },
        ]);
}
const stateIcons = {
    draft: "edit",
    review: "eye",
    rejected: "blocked",
    scheduled: "clock",
    sending: "retry",
    transferred: "send",
    published: "check",
    failed: "alert",
    cancelled: "close",
    deleted: "trash",
};
/** One entry of a calendar or of a list of posts, with its network badges. */
export function CalendarEntry({ className, date, drag, item, followUpLabels = calendarBoardLabels.followUps, layout = "card", onSelect, relative = false, stateLabels = calendarBoardLabels.states, time, unitStyle, }) {
    const dragged = useRef(false);
    const when = date === undefined ? time : `${date}, ${time}`;
    const state = calendarItemState(item);
    const marks = followUpMarks(item);
    const collaborators = item.collaborators ?? [];
    const people = collaborators.length === 0
        ? undefined
        : `${followUpLabels.collaborators ?? "Collaborators"}: ${collaborators.join(", ")}`;
    const progress = item.progress?.sent === undefined && item.progress?.failed === undefined
        ? undefined
        : item.progress;
    const style = item.color === undefined
        ? undefined
        : { "--od-calendar-item-color": item.color };
    const name = [
        date,
        time,
        item.title,
        item.summary,
        stateLabels[state],
        item.progress?.sent,
        item.progress?.failed,
        ...marks.map((mark) => `${followUpLabels[mark.kind]}: ${stateLabels[mark.state]}`),
        people,
    ]
        .filter(Boolean)
        .join(", ");
    return (_jsxs("button", { className: classes("od-calendar-item", className), "data-layout": layout, "data-state": state, "data-wide-preview": item.preview?.aspect === "wide" ? true : undefined, draggable: drag === undefined ? undefined : true, onDragStart: (event) => {
            if (drag === undefined)
                return;
            dragged.current = true;
            drag.onStart(event);
        }, onDragEnd: () => {
            drag?.onEnd();
            window.setTimeout(() => {
                dragged.current = false;
            }, 0);
        }, onClick: () => {
            if (!dragged.current)
                onSelect(item);
        }, style: style, title: relative ? when : undefined, type: "button", children: [_jsx("span", { className: "od-visually-hidden", children: name }), _jsx("span", { className: "od-calendar-item-bar" }), _jsxs("span", { "aria-hidden": "true", className: "od-calendar-item-main", children: [_jsxs("span", { className: "od-calendar-item-top", children: [_jsx("span", { className: "od-calendar-item-state", title: stateLabels[state], children: _jsx(Icon, { name: stateIcons[state], size: 13 }) }), item.allDay === true && date === undefined ? null : relative ? (_jsx(RelativeTime, { title: when, unitStyle: unitStyle, value: item.start })) : (_jsx("time", { dateTime: item.start, children: when })), _jsx("span", { className: "od-calendar-item-networks", children: item.targets.map((target) => (_jsx(NetworkIcon, { badge: true, className: "od-calendar-item-network", "data-state": target.state, network: target.network }, target.id))) }), _jsxs("span", { className: "od-calendar-item-follow-ups", children: [marks.map((mark) => (_jsxs("span", { className: "od-calendar-item-follow-up", "data-state": mark.state, title: `${followUpLabels[mark.kind]}: ${stateLabels[mark.state]}`, children: [_jsx(Icon, { name: mark.kind === "comment" ? "message" : "heart", size: 12 }), mark.count > 1 ? mark.count : null] }, mark.kind))), people === undefined ? null : (_jsxs("span", { className: "od-calendar-item-follow-up od-calendar-item-collaborators", title: people, children: [_jsx(Icon, { name: "users", size: 12 }), collaborators.length > 1 ? collaborators.length : null] }))] }), progress === undefined ? null : (_jsxs("span", { className: "od-calendar-item-progress", children: [progress.sent === undefined ? null : (_jsx("span", { className: "od-calendar-item-sent", children: progress.sent })), progress.failed === undefined ? null : (_jsxs("span", { className: "od-calendar-item-failed", children: [_jsx(Icon, { name: "alert", size: 12 }), progress.failed] }))] }))] }), _jsxs("span", { className: "od-calendar-item-title", children: [item.title, item.summary ? (_jsx("span", { className: "od-calendar-item-summary", children: item.summary })) : null] })] }), item.preview ? (_jsx("span", { className: "od-calendar-item-preview", "data-video": item.preview.video === true, children: _jsx("img", { alt: "", loading: "lazy", src: item.preview.src }) })) : null] }));
}
//# sourceMappingURL=CalendarEntry.js.map