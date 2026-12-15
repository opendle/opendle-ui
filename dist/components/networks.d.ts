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
export declare const networkNames: KnownNetwork[];
/** True when this package has the mark of the network. */
export declare function isKnownNetwork(network: NetworkName): network is KnownNetwork;
/**
 * The display name of a social network. An unknown network shows its name
 * with a capital letter; a host that has a better label gives it itself.
 */
export declare function networkLabel(network: NetworkName): string;
/**
 * The public profile address of an account handle, or `null` when the
 * network has no stable address for a handle. The handle can start with `@`.
 */
export declare function profileUrl(network: NetworkName, handle: string): string | null;
//# sourceMappingURL=networks.d.ts.map