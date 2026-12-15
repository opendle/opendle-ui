import { classes } from "./classes.js";
import { profileUrl, type NetworkName } from "./networks.js";

export interface HandleListProps {
  /** The network of the accounts. It gives the profile address of each one. */
  readonly network: NetworkName;
  /** The account handles, with or without `@`. Each shows as `@handle`. */
  readonly handles: readonly string[];
  /** The accessible name of the list. */
  readonly label?: string;
  readonly className?: string;
}

/** The handles without `@`, each one time in any case. */
function bareHandles(handles: readonly string[]): readonly string[] {
  const found = new Map<string, string>();
  for (const handle of handles) {
    const bare = handle.trim().replace(/^@+/, "");
    if (bare !== "" && !found.has(bare.toLowerCase()))
      found.set(bare.toLowerCase(), bare);
  }
  return [...found.values()];
}

/**
 * Account handles on one line, each as `@handle` in the case that the host
 * gives. A handle is a link to its profile when the network has a stable
 * profile address.
 */
export function HandleList({
  className,
  handles,
  label,
  network,
}: HandleListProps) {
  return (
    <ul aria-label={label} className={classes("od-handle-list", className)}>
      {bareHandles(handles).map((bare) => {
        const url = profileUrl(network, bare);
        return (
          <li key={bare.toLowerCase()}>
            {url === null ? (
              <span className="od-handle">@{bare}</span>
            ) : (
              <a
                className="od-handle"
                href={url}
                rel="noreferrer"
                target="_blank"
              >
                @{bare}
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}
