import { networkMarks } from "./iconData.js";

/** A network that has its own mark and label in this package. */
export type KnownNetwork = keyof typeof networkMarks;

/**
 * The name of a social network, for example `youtube`. A host can show a
 * network that this package does not know: it gets a generic mark and a
 * label from its name.
 */
export type NetworkName = string;

/** The networks that have their own mark. */
export const networkNames = Object.keys(networkMarks) as KnownNetwork[];

/** True when this package has the mark of the network. */
export function isKnownNetwork(network: NetworkName): network is KnownNetwork {
  return Object.hasOwn(networkMarks, network);
}

/**
 * The display name of a social network. An unknown network shows its name
 * with a capital letter; a host that has a better label gives it itself.
 */
export function networkLabel(network: NetworkName): string {
  if (isKnownNetwork(network)) return networkMarks[network].label;
  const words = network.replaceAll(/[_-]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The profile address of each network, before the handle. */
const profilePrefixes: Readonly<Record<string, string>> = {
  bluesky: "https://bsky.app/profile/",
  instagram: "https://www.instagram.com/",
  threads: "https://www.threads.com/@",
  tiktok: "https://www.tiktok.com/@",
  x: "https://x.com/",
  youtube: "https://www.youtube.com/@",
};

/**
 * The public profile address of an account handle, or `null` when the
 * network has no stable address for a handle. The handle can start with `@`.
 */
export function profileUrl(
  network: NetworkName,
  handle: string,
): string | null {
  const prefix = profilePrefixes[network];
  const bare = handle.trim().replace(/^@+/, "");
  if (prefix === undefined || bare === "") return null;
  const path = encodeURIComponent(bare);
  return network === "instagram" ? `${prefix}${path}/` : `${prefix}${path}`;
}
