import { Avatar } from "./Avatar.js";
import { classes } from "./classes.js";
import { NetworkIcon } from "./Icon.js";
import type { NetworkName } from "./networks.js";

export interface ChannelAvatarProps {
  /** The channel name. The first letter shows when there is no picture. */
  readonly name: string;
  readonly network: NetworkName;
  readonly src?: string | null | undefined;
  /**
   * Small is 24 px, for a list, a tab or a navigation link. Default is 32 px,
   * for a row or a chip. Large is 44 px, for a title or a settings row.
   */
  readonly size?: "small" | "default" | "large";
  readonly className?: string;
}

/**
 * The mark of a channel: its round picture with the badge of its network at
 * the bottom right. Use it in each place that shows a channel. Only a place
 * that shows networks, not channels, uses `NetworkIcon`. The network name is
 * the accessible name of the badge.
 */
export function ChannelAvatar({
  className,
  name,
  network,
  size = "default",
  src,
}: ChannelAvatarProps) {
  return (
    <span
      className={classes("od-channel-avatar", className)}
      data-size={size === "default" ? undefined : size}
    >
      <Avatar name={name} shape="circle" src={src} />
      <NetworkIcon badge network={network} />
    </span>
  );
}
