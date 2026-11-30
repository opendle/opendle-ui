import { networkMarks } from "./iconData.js";
/** The networks that have their own mark. */
export const networkNames = Object.keys(networkMarks);
/** True when this package has the mark of the network. */
export function isKnownNetwork(network) {
    return Object.hasOwn(networkMarks, network);
}
/**
 * The display name of a social network. An unknown network shows its name
 * with a capital letter; a host that has a better label gives it itself.
 */
export function networkLabel(network) {
    if (isKnownNetwork(network))
        return networkMarks[network].label;
    const words = network.replaceAll(/[_-]+/g, " ").trim();
    return words.charAt(0).toUpperCase() + words.slice(1);
}
//# sourceMappingURL=networks.js.map