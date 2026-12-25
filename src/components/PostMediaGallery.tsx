import { useState, type CSSProperties, type SyntheticEvent } from "react";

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
}

export interface PostMediaGalleryProps {
  readonly media: readonly PostDetailMedia[];
  readonly playLabel: string;
}

/** The media of a post, one at a time. A video plays in its place. */
export function PostMediaGallery({ media, playLabel }: PostMediaGalleryProps) {
  const [index, setIndex] = useState(0);
  const shown = media[index] ?? media[0];
  if (shown === undefined) return null;
  return (
    <div className="od-post-detail-gallery">
      <MediaTile key={shown.src} media={shown} playLabel={playLabel} />
      {media.length < 2 ? null : (
        <div className="od-post-detail-gallery-controls" aria-label="Media">
          <Button
            variant="quiet"
            aria-label="Previous image"
            disabled={index === 0}
            onClick={() => {
              setIndex((current) => Math.max(0, current - 1));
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
              setIndex((current) => Math.min(media.length - 1, current + 1));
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
}

function MediaTile({ media, playLabel }: MediaTileProps) {
  const [playing, setPlaying] = useState(false);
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
      >
        {media.type === "embed" ? (
          // react-doctor-disable-next-line react-doctor/iframe-missing-sandbox -- The player is always on another site, so it cannot remove its sandbox. It needs its own scripts and storage.
          <iframe
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation allow-same-origin allow-scripts"
            src={media.src}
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
          setPlaying(true);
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
