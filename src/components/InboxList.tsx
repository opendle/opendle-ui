import { useId, type KeyboardEvent, type MouseEvent } from "react";

import { Avatar } from "./Avatar.js";
import { classes } from "./classes.js";
import { Icon, NetworkIcon } from "./Icon.js";
import type { NetworkName } from "./networks.js";

export interface InboxEntry {
  readonly id: string;
  readonly network: NetworkName;
  readonly authorName: string;
  readonly avatarUrl: string | null;
  readonly text: string;
  /** The time, already formatted. */
  readonly when: string;
  readonly createdAt: string;
  /** The post that the message is about. */
  readonly context?: string;
  /** A short state label, for example `Replied`, next to the time. */
  readonly status?: string;
  readonly href: string;
}

interface InboxGroup {
  readonly id: string;
  /** The post title above the group. Omit for standalone messages without a post. */
  readonly title?: string | null;
  /** Accessible name when the group has no post card. */
  readonly label?: string;
  readonly thumbnailUrl?: string | null;
  readonly items: readonly InboxEntry[];
  /** The number of messages next to the title, for example "40". */
  readonly count?: string;
  /** What the count says to a screen reader, for example "40 comments". */
  readonly countLabel?: string;
  /**
   * With `onToggle`, the post shows or hides its messages. A closed group
   * keeps the selected message in view.
   */
  readonly open?: boolean;
  readonly onToggle?: (open: boolean) => void;
  /** With it, a button after the rows asks for older messages of the group. */
  readonly onLoadMore?: () => void;
}

export interface InboxListProps {
  readonly items: readonly InboxEntry[];
  /** Groups in host order. Their items replace the flat list. */
  readonly groups?: readonly InboxGroup[];
  readonly selectedId?: string | null;
  /** Called for an unmodified click, with the event to prevent. */
  readonly onOpen?: (
    item: InboxEntry,
    event: MouseEvent<HTMLAnchorElement>,
  ) => void;
  readonly empty: string;
  /** With it, a button at the end asks for older messages. */
  readonly onLoadMore?: () => void;
  readonly moreLabel?: string;
  /** The label of the button of a group with `onLoadMore`. */
  readonly groupMoreLabel?: string;
  /** The accessible name of the list. */
  readonly label: string;
  readonly className?: string;
}

/**
 * The up and down arrow keys move the focus between the messages and the
 * posts that open.
 */
function moveFocus(event: KeyboardEvent<HTMLElement>) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
  if (step === 0) return;
  event.preventDefault();
  const rows = [
    ...(event.currentTarget
      .closest(".od-inbox")
      ?.querySelectorAll<HTMLElement>(
        ".od-inbox-row, button.od-inbox-group-post",
      ) ?? []),
  ];
  rows[rows.indexOf(event.currentTarget) + step]?.focus();
}

interface InboxRowProps {
  readonly item: InboxEntry;
  readonly selectedId: string | null;
  readonly onOpen: InboxListProps["onOpen"];
  readonly grouped?: boolean;
}

function InboxRow({
  grouped = false,
  item,
  onOpen,
  selectedId,
}: InboxRowProps) {
  return (
    <a
      aria-current={item.id === selectedId ? "true" : undefined}
      className="od-inbox-row"
      href={item.href}
      onClick={(event) => {
        onOpen?.(item, event);
      }}
      onKeyDown={moveFocus}
    >
      <span className="od-inbox-avatar">
        <Avatar name={item.authorName} src={item.avatarUrl} />
        <NetworkIcon badge network={item.network} />
      </span>
      <span className="od-inbox-copy">
        <span className="od-inbox-head">
          <strong>{item.authorName}</strong>
          {item.status ? (
            <span className="od-inbox-status">{item.status}</span>
          ) : null}
          <time dateTime={item.createdAt}>{item.when}</time>
        </span>
        <span className="od-inbox-text">{item.text}</span>
        {!grouped && item.context ? (
          <span className="od-inbox-context">{item.context}</span>
        ) : null}
      </span>
    </a>
  );
}

interface InboxGroupSectionProps {
  readonly group: InboxGroup;
  readonly first: InboxEntry;
  readonly moreLabel: string;
  readonly onOpen: InboxListProps["onOpen"];
  readonly selectedId: string | null;
}

/** The messages of one post, below its picture and its title. */
function InboxGroupSection({
  first,
  group,
  moreLabel,
  onOpen,
  selectedId,
}: InboxGroupSectionProps) {
  const messagesId = useId();
  const { onToggle, open = true } = group;
  const title = group.title ?? "";
  const hasHeader = title !== "" || Boolean(group.thumbnailUrl);
  const closed = hasHeader && onToggle !== undefined && !open;
  const items = closed
    ? group.items.filter((item) => item.id === selectedId)
    : group.items;
  const rows = (
    <>
      {items.map((item) => (
        <InboxRow
          grouped={hasHeader}
          item={item}
          key={item.id}
          onOpen={onOpen}
          selectedId={selectedId}
        />
      ))}
      {closed || group.onLoadMore === undefined ? null : (
        <button
          className="od-inbox-group-more"
          onClick={group.onLoadMore}
          type="button"
        >
          {moreLabel}
        </button>
      )}
    </>
  );
  const post = (
    <>
      <span className="od-inbox-group-picture">
        {group.thumbnailUrl ? (
          <img alt="" loading="lazy" src={group.thumbnailUrl} />
        ) : (
          <NetworkIcon aria-hidden network={first.network} />
        )}
      </span>
      <span className="od-inbox-group-title">{title}</span>
      {group.count === undefined ? null : (
        <span className="od-inbox-group-count">
          <span aria-hidden={group.countLabel !== undefined}>
            {group.count}
          </span>
          {group.countLabel === undefined ? null : (
            <span className="od-visually-hidden">{group.countLabel}</span>
          )}
        </span>
      )}
    </>
  );
  return (
    <section
      aria-label={
        hasHeader
          ? title || first.authorName
          : (group.label ?? first.authorName)
      }
      className="od-inbox-group"
    >
      {!hasHeader ? null : onToggle === undefined ? (
        <a
          className="od-inbox-group-post"
          href={first.href}
          onClick={(event) => {
            onOpen?.(first, event);
          }}
          title={title}
        >
          {post}
        </a>
      ) : (
        <button
          aria-controls={messagesId}
          aria-expanded={open}
          className="od-inbox-group-post"
          onClick={(event) => {
            const post = event.currentTarget;
            const section = post.parentElement;
            // The post is stuck at the top of the list: without its messages,
            // the list would jump to later posts.
            if (
              open &&
              section !== null &&
              section.getBoundingClientRect().top <
                post.getBoundingClientRect().top - 1
            )
              section.scrollIntoView({ block: "start" });
            onToggle(!open);
          }}
          onKeyDown={moveFocus}
          title={title}
          type="button"
        >
          {post}
          <Icon name="chevron-down" size={16} />
        </button>
      )}
      {hasHeader ? (
        <div className="od-inbox-group-comments" id={messagesId}>
          {rows}
        </div>
      ) : (
        rows
      )}
    </section>
  );
}

/** The messages of an inbox. Optional post cards keep related rows together. */
export function InboxList({
  className,
  empty,
  groupMoreLabel = "Show more",
  groups,
  items,
  label,
  moreLabel = "Older",
  onLoadMore,
  onOpen,
  selectedId = null,
}: InboxListProps) {
  if (groups === undefined ? items.length === 0 : groups.length === 0) {
    return <p className="od-inbox-empty">{empty}</p>;
  }
  return (
    <nav aria-label={label} className={classes("od-inbox", className)}>
      {groups === undefined
        ? items.map((item) => (
            <InboxRow
              item={item}
              key={item.id}
              onOpen={onOpen}
              selectedId={selectedId}
            />
          ))
        : groups.map((group) => {
            const first = group.items[0];
            if (first === undefined) return null;
            return (
              <InboxGroupSection
                first={first}
                group={group}
                key={group.id}
                moreLabel={groupMoreLabel}
                onOpen={onOpen}
                selectedId={selectedId}
              />
            );
          })}
      {onLoadMore === undefined ? null : (
        <button className="od-calendar-more" onClick={onLoadMore} type="button">
          {moreLabel}
        </button>
      )}
    </nav>
  );
}
