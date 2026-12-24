import type { NetworkName } from "./networks.js";

/**
 * The state of a post on one network. `draft`, `review` and `rejected` are
 * the stages before the release; the others are the states of the send.
 * `transferred`: the network or a delivery service holds the post for its
 * time. `deleted`: the post was deleted on its network.
 */
export type CalendarItemState =
  | "draft"
  | "review"
  | "rejected"
  | "scheduled"
  | "sending"
  | "transferred"
  | "published"
  | "failed"
  | "cancelled"
  | "deleted";

export interface CalendarItemTarget {
  readonly id: string;
  readonly network: NetworkName;
  readonly state: CalendarItemState;
}

export interface CalendarItemProgress {
  readonly sent?: string;
  readonly failed?: string;
}

/** A comment or a like that follows the post on one network. */
export interface CalendarFollowUp {
  readonly id: string;
  readonly kind: "comment" | "like";
  readonly state: CalendarItemState;
}

/** One entry of the calendar. It can go to several networks. */
export interface CalendarItem {
  readonly id: string;
  /** The ISO 8601 instant of the entry. */
  readonly start: string;
  readonly title: string;
  /** A small picture of the media. A video gets a play mark. */
  readonly preview?: {
    readonly src: string;
    readonly video?: boolean;
    /** `wide` shows a 16:9 thumbnail across the top of the card. */
    readonly aspect?: "square" | "wide";
  };
  /** Omit the clock time when the entry is a whole-day release date. */
  readonly allDay?: boolean;
  /** A CSS colour for the bar at the start of the entry. */
  readonly color?: string;
  /** A short line of facts, for example "18.4K views · 37 comments". */
  readonly summary?: string;
  /**
   * The progress of the send, already formatted: `sent`, for example
   * "3 of 5 sent", and `failed`, for example "1 failed". The failure shows
   * in the danger tone.
   */
  readonly progress?: CalendarItemProgress;
  readonly targets: readonly CalendarItemTarget[];
  /** The comments and likes after the publication, on all networks. */
  readonly followUps?: readonly CalendarFollowUp[];
  /** The account handles that the post invites, each with its `@`. */
  readonly collaborators?: readonly string[];
}

export interface CalendarFollowUpLabels {
  readonly comment: string;
  readonly like: string;
  /** The name of the collaborators mark. */
  readonly collaborators?: string;
}

export interface CalendarBoardLabels {
  readonly board: string;
  readonly today: string;
  readonly empty: string;
  readonly earlier: string;
  readonly later: string;
  readonly time: string;
  readonly states: Readonly<Record<CalendarItemState, string>>;
  readonly followUps: CalendarFollowUpLabels;
  /** The name of the action that creates an entry at a day or a time. */
  readonly create?: string;
}

export const calendarBoardLabels: CalendarBoardLabels = {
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

const statePriority: readonly CalendarItemState[] = [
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
export function urgentState(
  states: readonly CalendarItemState[],
): CalendarItemState {
  const present = new Set(states);
  return statePriority.find((state) => present.has(state)) ?? "scheduled";
}

/** The state of an entry: the most urgent state of its networks. */
export function calendarItemState(item: CalendarItem): CalendarItemState {
  return urgentState(item.targets.map((target) => target.state));
}
