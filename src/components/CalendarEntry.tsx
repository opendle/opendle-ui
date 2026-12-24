import { useRef, type CSSProperties } from "react";

import {
  calendarBoardLabels,
  calendarItemState,
  urgentState,
  type CalendarFollowUpLabels,
  type CalendarItem,
  type CalendarItemState,
} from "./calendarItems.js";
import { classes } from "./classes.js";
import type { CalendarEntryDrag } from "./useCalendarDrag.js";
import { Icon, NetworkIcon, type IconName } from "./Icon.js";
import { RelativeTime } from "./RelativeTime.js";

export interface CalendarEntryProps {
  readonly item: CalendarItem;
  /** The time of the entry, already formatted. */
  readonly time: string;
  /** A day before the time, for a list that is not grouped by day. */
  readonly date?: string;
  /**
   * Show the time relative to now, for example "in 1d 12h". The date and the
   * time go to the title of the entry and to the accessible name.
   */
  readonly relative?: boolean;
  /** The unit length of a relative time: `narrow` gives "in 3h". */
  readonly unitStyle?: Intl.RelativeTimeFormatStyle | undefined;
  readonly onSelect: (item: CalendarItem) => void;
  /** Drag behavior supplied by the calendar board. */
  readonly drag?: CalendarEntryDrag | undefined;
  /** `row` puts all parts on one line when the width permits. */
  readonly layout?: "card" | "row";
  readonly stateLabels?: Readonly<Record<CalendarItemState, string>>;
  readonly followUpLabels?: CalendarFollowUpLabels;
  readonly className?: string;
}

interface FollowUpMark {
  readonly kind: "comment" | "like";
  readonly count: number;
  readonly state: CalendarItemState;
}

/** One mark per kind of follow-up, with its count and its most urgent state. */
function followUpMarks(item: CalendarItem): readonly FollowUpMark[] {
  // A cancelled comment or like does not count.
  const states: Record<FollowUpMark["kind"], CalendarItemState[]> = {
    comment: [],
    like: [],
  };
  for (const followUp of item.followUps ?? []) {
    if (followUp.state !== "cancelled")
      states[followUp.kind].push(followUp.state);
  }
  return (["comment", "like"] as const).flatMap((kind) =>
    states[kind].length === 0
      ? []
      : [
          {
            kind,
            count: states[kind].length,
            state: urgentState(states[kind]),
          },
        ],
  );
}

const stateIcons: Record<CalendarItemState, IconName> = {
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
export function CalendarEntry({
  className,
  date,
  drag,
  item,
  followUpLabels = calendarBoardLabels.followUps,
  layout = "card",
  onSelect,
  relative = false,
  stateLabels = calendarBoardLabels.states,
  time,
  unitStyle,
}: CalendarEntryProps) {
  const dragged = useRef(false);
  const when = date === undefined ? time : `${date}, ${time}`;
  const state = calendarItemState(item);
  const marks = followUpMarks(item);
  const collaborators = item.collaborators ?? [];
  const people =
    collaborators.length === 0
      ? undefined
      : `${followUpLabels.collaborators ?? "Collaborators"}: ${collaborators.join(", ")}`;
  const progress =
    item.progress?.sent === undefined && item.progress?.failed === undefined
      ? undefined
      : item.progress;
  const style =
    item.color === undefined
      ? undefined
      : ({ "--od-calendar-item-color": item.color } as CSSProperties);
  const name = [
    date,
    time,
    item.title,
    item.summary,
    stateLabels[state],
    item.progress?.sent,
    item.progress?.failed,
    ...marks.map(
      (mark) => `${followUpLabels[mark.kind]}: ${stateLabels[mark.state]}`,
    ),
    people,
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <button
      className={classes("od-calendar-item", className)}
      data-layout={layout}
      data-state={state}
      data-wide-preview={item.preview?.aspect === "wide" ? true : undefined}
      draggable={drag === undefined ? undefined : true}
      onDragStart={(event) => {
        if (drag === undefined) return;
        dragged.current = true;
        drag.onStart(event);
      }}
      onDragEnd={() => {
        drag?.onEnd();
        window.setTimeout(() => {
          dragged.current = false;
        }, 0);
      }}
      onClick={() => {
        if (!dragged.current) onSelect(item);
      }}
      style={style}
      title={relative ? when : undefined}
      type="button"
    >
      <span className="od-visually-hidden">{name}</span>
      <span className="od-calendar-item-bar" />
      <span aria-hidden="true" className="od-calendar-item-main">
        <span className="od-calendar-item-top">
          <span className="od-calendar-item-state" title={stateLabels[state]}>
            <Icon name={stateIcons[state]} size={13} />
          </span>
          {item.allDay === true && date === undefined ? null : relative ? (
            <RelativeTime
              title={when}
              unitStyle={unitStyle}
              value={item.start}
            />
          ) : (
            <time dateTime={item.start}>{when}</time>
          )}
          <span className="od-calendar-item-networks">
            {item.targets.map((target) => (
              <NetworkIcon
                badge
                className="od-calendar-item-network"
                data-state={target.state}
                key={target.id}
                network={target.network}
              />
            ))}
          </span>
          <span className="od-calendar-item-follow-ups">
            {marks.map((mark) => (
              <span
                className="od-calendar-item-follow-up"
                data-state={mark.state}
                key={mark.kind}
                title={`${followUpLabels[mark.kind]}: ${stateLabels[mark.state]}`}
              >
                <Icon
                  name={mark.kind === "comment" ? "message" : "heart"}
                  size={12}
                />
                {mark.count > 1 ? mark.count : null}
              </span>
            ))}
            {people === undefined ? null : (
              <span
                className="od-calendar-item-follow-up od-calendar-item-collaborators"
                title={people}
              >
                <Icon name="users" size={12} />
                {collaborators.length > 1 ? collaborators.length : null}
              </span>
            )}
          </span>
          {progress === undefined ? null : (
            <span className="od-calendar-item-progress">
              {progress.sent === undefined ? null : (
                <span className="od-calendar-item-sent">{progress.sent}</span>
              )}
              {progress.failed === undefined ? null : (
                <span className="od-calendar-item-failed">
                  <Icon name="alert" size={12} />
                  {progress.failed}
                </span>
              )}
            </span>
          )}
        </span>
        <span className="od-calendar-item-title">
          {item.title}
          {item.summary ? (
            <span className="od-calendar-item-summary">{item.summary}</span>
          ) : null}
        </span>
      </span>
      {item.preview ? (
        <span
          className="od-calendar-item-preview"
          data-video={item.preview.video === true}
        >
          <img alt="" loading="lazy" src={item.preview.src} />
        </span>
      ) : null}
    </button>
  );
}
