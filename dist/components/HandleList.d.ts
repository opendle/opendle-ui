import { type NetworkName } from "./networks.js";
export interface HandleListProps {
    /** The network of the accounts. It gives the profile address of each one. */
    readonly network: NetworkName;
    /** The account handles, with or without `@`. Each shows as `@handle`. */
    readonly handles: readonly string[];
    /** The accessible name of the list. */
    readonly label?: string;
    readonly className?: string;
}
/**
 * Account handles on one line, each as `@handle` in the case that the host
 * gives. A handle is a link to its profile when the network has a stable
 * profile address.
 */
export declare function HandleList({ className, handles, label, network, }: HandleListProps): import("react").JSX.Element;
//# sourceMappingURL=HandleList.d.ts.map