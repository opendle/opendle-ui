/** The query parameter that names the workspace of an app link. */
const PARAMETER = "workspace";

interface LinkParts {
  readonly base: string;
  readonly query: string | null;
  readonly hash: string;
}

function partsOf(link: string): LinkParts {
  const hashAt = link.indexOf("#");
  const beforeHash = hashAt < 0 ? link : link.slice(0, hashAt);
  const hash = hashAt < 0 ? "" : link.slice(hashAt);
  const queryAt = beforeHash.indexOf("?");
  return queryAt < 0
    ? { base: beforeHash, query: null, hash }
    : {
        base: beforeHash.slice(0, queryAt),
        query: beforeHash.slice(queryAt + 1),
        hash,
      };
}

function nameOf(part: string): string {
  const name = part.split("=", 1)[0] ?? "";
  try {
    return decodeURIComponent(name.replaceAll("+", " "));
  } catch {
    return name;
  }
}

/**
 * Return an app path or URL with `workspace=<workspaceId>` in its query.
 *
 * The parameter goes after the other query parameters and before the
 * `#fragment`. A link with a `workspace` parameter stays as it is. This is
 * the same rule as `opendle.workspace_links.workspace_link` in opendle-lib.
 */
export function workspaceLink(path: string, workspaceId: string): string {
  if (workspaceId === "") {
    throw new Error("A workspace link needs a workspace ID.");
  }
  const { base, query, hash } = partsOf(path);
  if (requestedWorkspace(path) !== null) return path;
  const separator =
    query === null ? "?" : query === "" || query.endsWith("&") ? "" : "&";
  return `${base}${query === null ? "" : `?${query}`}${separator}${PARAMETER}=${encodeURIComponent(workspaceId)}${hash}`;
}

/** The workspace ID that a link names, or null. */
export function requestedWorkspace(link: string): string | null {
  const { query } = partsOf(link);
  return query === null ? null : new URLSearchParams(query).get(PARAMETER);
}

/** The link without its `workspace` parameter; other parts stay as they are. */
export function withoutWorkspace(link: string): string {
  const { base, query, hash } = partsOf(link);
  if (query === null) return link;
  const kept = query
    .split("&")
    .filter((part) => part !== "" && nameOf(part) !== PARAMETER);
  return `${base}${kept.length === 0 ? "" : `?${kept.join("&")}`}${hash}`;
}
