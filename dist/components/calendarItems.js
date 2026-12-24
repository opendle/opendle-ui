export const calendarBoardLabels = {
    board: "Calendar",
    today: "Today",
    empty: "No posts",
    earlier: "Earlier",
    later: "Later",
    time: "Time",
    states: {
        draft: "Draft",
        review: "In review",
        rejected: "Rejected",
        scheduled: "Scheduled",
        sending: "Sending",
        transferred: "With network",
        published: "Published",
        failed: "Failed",
        cancelled: "Cancelled",
        deleted: "Deleted",
    },
    followUps: {
        comment: "Comments",
        like: "Like",
        collaborators: "Collaborators",
    },
    create: "New post",
};
const statePriority = [
    "failed",
    "rejected",
    "review",
    "sending",
    "transferred",
    "scheduled",
    "published",
    "deleted",
    "cancelled",
    "draft",
];
/** The most urgent state of a list of states. */
export function urgentState(states) {
    const present = new Set(states);
    return statePriority.find((state) => present.has(state)) ?? "scheduled";
}
/** The state of an entry: the most urgent state of its networks. */
export function calendarItemState(item) {
    return urgentState(item.targets.map((target) => target.state));
}
//# sourceMappingURL=calendarItems.js.map