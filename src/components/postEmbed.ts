/** The player of a network for one post. */
export interface PostEmbed {
  /** The address for an `iframe`. The player starts at once. */
  readonly src: string;
  /** The address is always a video. Other posts can have no video. */
  readonly video: boolean;
  /**
   * The width divided by the height, for a player that shows the complete
   * post around the video. Other players take the proportions of the video.
   */
  readonly ratio?: number;
  /** The query parameter of `src` for the first second, when there is one. */
  readonly startParameter?: string;
}

/** Match the host name without its `www.`, `m.` or `web.` prefix. */
function hostOf(url: URL): string {
  return url.hostname.replace(/^(?:www|m|web)\./, "");
}

const videoId = /^[\w-]{6,}$/;

function youtubeEmbed(id: string | null | undefined): PostEmbed | null {
  if (id == null || !videoId.test(id)) return null;
  return {
    src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`,
    video: true,
    startParameter: "start",
  };
}

/**
 * The embedded player of a public post address, or `null` when the network
 * has none for it. Load it only when the user asks for it: the network then
 * gets the request of the browser.
 */
export function postEmbed(address: string | null): PostEmbed | null {
  if (address === null || !URL.canParse(address)) return null;
  const url = new URL(address);
  if (url.protocol !== "https:") return null;
  const path = url.pathname;
  switch (hostOf(url)) {
    case "youtu.be":
      return youtubeEmbed(path.split("/")[1]);
    case "youtube.com":
      return youtubeEmbed(
        path === "/watch"
          ? url.searchParams.get("v")
          : /^\/(?:shorts|live|embed)\/([^/]+)/.exec(path)?.[1],
      );
    case "tiktok.com": {
      const id = /^\/@[^/]+\/video\/(\d+)/.exec(path)?.[1];
      return id === undefined
        ? null
        : {
            src: `https://www.tiktok.com/player/v1/${id}?autoplay=1&rel=0`,
            video: true,
          };
    }
    case "instagram.com": {
      const [, kind, id] =
        /^\/(?:[^/]+\/)?(p|reel|reels|tv)\/([\w-]+)/.exec(path) ?? [];
      if (kind === undefined || id === undefined) return null;
      const post = kind === "p" ? "p" : "reel";
      return {
        src: `https://www.instagram.com/${post}/${id}/embed/`,
        video: post === "reel",
        ratio: 0.52,
      };
    }
    case "facebook.com": {
      if (!/^\/(?:reel\/\d+|watch\/?$|[^/]+\/videos\/)/.test(path)) return null;
      const player = new URL("https://www.facebook.com/plugins/video.php");
      player.searchParams.set("href", url.href);
      player.searchParams.set("show_text", "false");
      player.searchParams.set("autoplay", "true");
      return { src: player.href, video: true };
    }
    case "x.com":
    case "twitter.com": {
      const id = /^\/(?:[^/]+|i\/web)\/status\/(\d+)/.exec(path)?.[1];
      return id === undefined
        ? null
        : {
            src: `https://platform.twitter.com/embed/Tweet.html?id=${id}&dnt=true`,
            video: false,
            ratio: 0.62,
          };
    }
    default:
      return null;
  }
}
