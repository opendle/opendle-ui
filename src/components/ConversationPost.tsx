import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from "react";

import { classes } from "./classes.js";
import { Icon, NetworkIcon } from "./Icon.js";
import type { NetworkName } from "./networks.js";
import {
  PostMediaGallery,
  type PostDetailMedia,
  type PostPlayer,
} from "./PostMediaGallery.js";

export interface ConversationPostProps {
  readonly network: NetworkName;
  readonly title: ReactNode;
  /** The time, already formatted. */
  readonly when?: string;
  readonly text?: string;
  /** The pictures and the videos of the post. A video plays in its place. */
  readonly media?: readonly PostDetailMedia[];
  /** Short facts, for example "18.4K views". */
  readonly stats?: readonly string[];
  /** The address of the post on the network. With it, the title is a link. */
  readonly url?: string | null;
  readonly openLabel?: string;
  /** The button that shows all of a long text, and the one that shortens it. */
  readonly moreLabel?: string;
  readonly lessLabel?: string;
  readonly playLabel?: string;
  /** Play the video of the post from a time. */
  readonly playerRef?: Ref<PostPlayer>;
  readonly className?: string;
}

/** The lines of a long text that fit, before the button for all of it. */
interface TextFit {
  readonly long: boolean;
  /** `null` when the styles set the number of lines. */
  readonly lines: number | null;
}

const fewestLines = 3;
/** The height of the button below the text. */
const moreHeight = 26;

/**
 * Compare the text with its room. Next to the messages, the room is a size
 * container that takes the rest of the column, so a text has the button only
 * when the column would scroll without it. Elsewhere, the text has a fixed
 * number of lines.
 */
function fitText(room: HTMLElement, text: HTMLElement): TextFit {
  if (getComputedStyle(room).containerType !== "size")
    return { long: text.scrollHeight > text.clientHeight + 1, lines: null };
  if (text.scrollHeight <= room.clientHeight + 1)
    return { long: false, lines: null };
  const lineHeight = Number.parseFloat(getComputedStyle(text).lineHeight);
  const lines = Math.floor((room.clientHeight - moreHeight) / lineHeight);
  return { long: true, lines: Math.max(fewestLines, lines || 0) };
}

/** The text of the post: the lines that fit, and all lines on request. */
function PostText({
  lessLabel,
  moreLabel,
  text,
}: {
  readonly text: string;
  readonly moreLabel: string;
  readonly lessLabel: string;
}) {
  const roomRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [fit, setFit] = useState<TextFit>({ long: false, lines: null });
  // Measure again when the size changes: the styles or the width can come
  // after the first layout.
  useLayoutEffect(() => {
    const room = roomRef.current;
    const element = textRef.current;
    if (room === null || element === null || expanded) return undefined;
    const measure = () => {
      const next = fitText(room, element);
      setFit((current) =>
        current.long === next.long && current.lines === next.lines
          ? current
          : next,
      );
    };
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(room);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [expanded, text]);
  return (
    <div
      className="od-conversation-post-copy"
      data-expanded={expanded}
      data-long={fit.long}
      ref={roomRef}
      style={
        fit.lines === null
          ? undefined
          : ({ "--od-conversation-post-lines": fit.lines } as CSSProperties)
      }
    >
      <p className="od-conversation-post-text" ref={textRef}>
        {text}
      </p>
      {fit.long ? (
        <button
          aria-expanded={expanded}
          className="od-conversation-post-more"
          onClick={() => {
            setExpanded((value) => !value);
          }}
          type="button"
        >
          {expanded ? lessLabel : moreLabel}
        </button>
      ) : null}
    </div>
  );
}

const noStats: readonly string[] = [];
const noMedia: readonly PostDetailMedia[] = [];

/** The post at the top of a conversation. */
export function ConversationPost({
  className,
  lessLabel = "Less",
  media = noMedia,
  moreLabel = "More",
  network,
  openLabel = "Open",
  playLabel = "Play video",
  playerRef,
  stats = noStats,
  text = "",
  title,
  url = null,
  when,
}: ConversationPostProps) {
  return (
    <article className={classes("od-conversation-post", className)}>
      <PostMediaGallery
        media={media}
        playLabel={playLabel}
        {...(playerRef === undefined ? {} : { playerRef })}
      />
      <div className="od-conversation-post-body">
        <div className="od-conversation-post-head">
          <NetworkIcon network={network} />
          <strong className="od-conversation-post-title">
            {url === null ? (
              title
            ) : (
              <a href={url} rel="noreferrer" target="_blank">
                {title}
              </a>
            )}
          </strong>
          {url === null ? null : (
            <a
              aria-label={openLabel}
              className="od-conversation-post-link"
              href={url}
              rel="noreferrer"
              target="_blank"
              title={openLabel}
            >
              <Icon name="external-link" size={14} />
            </a>
          )}
        </div>
        {when === undefined ? null : (
          <time className="od-conversation-post-time">{when}</time>
        )}
        {text === "" ? null : (
          <PostText
            key={text}
            lessLabel={lessLabel}
            moreLabel={moreLabel}
            text={text}
          />
        )}
        {stats.length === 0 ? null : (
          <p className="od-conversation-post-stats">
            {stats.map((stat) => (
              <span key={stat}>{stat}</span>
            ))}
          </p>
        )}
      </div>
    </article>
  );
}
