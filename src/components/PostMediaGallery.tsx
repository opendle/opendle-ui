import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type Ref,
  type SyntheticEvent,
} from "react";

import { Button } from "./Button.js";
import { Icon } from "./Icon.js";

export interface PostDetailMedia {
  /**
   * `embed` is the player of a network on its own site, for example from
   * `postEmbed`.
   */
  readonly type: "image" | "video" | "embed";
  readonly src: string;
  readonly alt?: string;
  /** A still picture for a video or an embedded player. */
  readonly poster?: string | null;
  /** The length of a video, for example "0:38". */
  readonly duration?: string | null;
  /**
   * The width of an embedded player divided by its height. Without it, the
   * player has the proportions of its still picture, or 16:9.
   */
  readonly ratio?: number;
  /**
   * The query parameter of an embedded player for its first second. Without
   * it, the player cannot start at a time.
   */
  readonly startParameter?: string;
}

/** Commands for the video of a post. */
export interface PostPlayer {
  /** Play the first video that `canPlayFrom` accepts, from a second. */
  readonly playFrom: (seconds: number) => void;
}

/** A video can start at a time: a file always, a player if it has a parameter. */
export function canPlayFrom(media: PostDetailMedia): boolean {
  return (
    media.type === "video" ||
    (media.type === "embed" && media.startParameter !== undefined)
  );
}

/** A request to play from a time. The same time again is a new request. */
interface PlayStart {
  readonly seconds: number;
  readonly request: number;
}

export interface PostMediaGalleryProps {
  readonly media: readonly PostDetailMedia[];
  readonly playLabel: string;
  readonly playerRef?: Ref<PostPlayer>;
}

/** The media of a post, one at a time. A video plays in its place. */
export function PostMediaGallery({
  media,
  playLabel,
  playerRef,
}: PostMediaGalleryProps) {
  const [index, setIndex] = useState(0);
  const [start, setStart] = useState<PlayStart | null>(null);
  useImperativeHandle(
    playerRef,
    () => ({
      playFrom: (seconds) => {
        const target = media.findIndex(canPlayFrom);
        if (target === -1) return;
        setIndex(target);
        setStart((current) => ({
          seconds,
          request: (current?.request ?? 0) + 1,
        }));
      },
    }),
    [media],
  );
  const show = (next: number) => {
    setStart(null);
    setIndex(next);
  };
  const shown = media[index] ?? media[0];
  if (shown === undefined) return null;
  return (
    <div className="od-post-detail-gallery">
      <MediaTile
        key={shown.src}
        media={shown}
        playLabel={playLabel}
        start={start}
      />
      {media.length < 2 ? null : (
        <div className="od-post-detail-gallery-controls" aria-label="Media">
          <Button
            variant="quiet"
            aria-label="Previous image"
            disabled={index === 0}
            onClick={() => {
              show(index - 1);
            }}
          >
            <Icon name="chevron-left" size={16} />
          </Button>
          <output>
            {index + 1} / {media.length}
          </output>
          <Button
            variant="quiet"
            aria-label="Next image"
            disabled={index >= media.length - 1}
            onClick={() => {
              show(index + 1);
            }}
          >
            <Icon name="chevron-right" size={16} />
          </Button>
        </div>
      )}
    </div>
  );
}

interface MediaTileProps {
  readonly media: PostDetailMedia;
  readonly playLabel: string;
  readonly start: PlayStart | null;
}

/** The address of an embedded player, with the second that it starts at. */
function embedSource(media: PostDetailMedia, start: PlayStart | null): string {
  if (start === null || media.startParameter === undefined) return media.src;
  const url = new URL(media.src);
  url.searchParams.set(media.startParameter, String(start.seconds));
  return url.href;
}

function MediaTile({ media, playLabel, start }: MediaTileProps) {
  const [pressed, setPressed] = useState(false);
  const playing = pressed || start !== null;
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (start === null) return;
    // Above the messages, the video can be out of view.
    frameRef.current?.scrollIntoView({ block: "nearest" });
    const video = videoRef.current;
    if (video === null) return;
    video.currentTime = start.seconds;
    // The browser can refuse to play. The controls stay.
    video.play().catch(() => undefined);
  }, [start]);
  // The proportions of the picture or the video, when it is loaded.
  const [measured, setMeasured] = useState<number | null>(null);
  const measure = (width: number, height: number) => {
    if (width > 0 && height > 0) setMeasured(width / height);
  };
  const measureImage = (event: SyntheticEvent<HTMLImageElement>) => {
    const { naturalHeight, naturalWidth } = event.currentTarget;
    measure(naturalWidth, naturalHeight);
  };
  const measureVideo = (event: SyntheticEvent<HTMLVideoElement>) => {
    const { videoHeight, videoWidth } = event.currentTarget;
    measure(videoWidth, videoHeight);
  };
  const ratio =
    playing && media.ratio !== undefined ? media.ratio : (measured ?? 16 / 9);
  const frame = {
    className: "od-post-detail-media",
    // A wide picture or video gets a wider column than a tall one.
    "data-wide": measured !== null && measured > 1,
    style: { "--od-post-media-ratio": ratio } as CSSProperties,
  };
  if (media.type === "image") {
    return (
      <div {...frame}>
        <img alt={media.alt ?? ""} onLoad={measureImage} src={media.src} />
      </div>
    );
  }
  if (playing) {
    return (
      <div
        {...frame}
        // A player with its own proportions shows the complete post.
        data-card={media.ratio !== undefined}
        data-playing="true"
        ref={frameRef}
      >
        {media.type === "embed" ? (
          // react-doctor-disable-next-line react-doctor/iframe-missing-sandbox -- The player is always on another site, so it cannot remove its sandbox. It needs its own scripts and storage.
          <iframe
            key={start?.request ?? 0}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation allow-same-origin allow-scripts"
            src={embedSource(media, start)}
            title={playLabel}
          />
        ) : (
          // react-doctor-disable-next-line react-doctor/media-has-caption -- The host has no caption track for a social video.
          <video
            aria-label={playLabel}
            autoPlay
            controls
            onLoadedMetadata={measureVideo}
            playsInline
            ref={videoRef}
            {...(media.poster ? { poster: media.poster } : {})}
            src={media.src}
          />
        )}
      </div>
    );
  }
  return (
    <div {...frame}>
      {media.poster ? (
        <img alt="" onLoad={measureImage} src={media.poster} />
      ) : media.type === "embed" ? null : (
        // react-doctor-disable-next-line react-doctor/media-has-caption -- This muted video supplies a still preview only.
        <video
          aria-label={playLabel}
          muted
          onLoadedMetadata={measureVideo}
          playsInline
          preload="metadata"
          src={media.src}
        />
      )}
      <button
        aria-label={playLabel}
        className="od-post-detail-play"
        onClick={() => {
          setPressed(true);
        }}
        title={playLabel}
        type="button"
      >
        <Icon name="play" />
      </button>
      {media.duration ? (
        <span className="od-post-detail-duration">{media.duration}</span>
      ) : null}
    </div>
  );
}
