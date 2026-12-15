import { useEffect, useEffectEvent, useState, type ReactNode } from "react";

import { requestedWorkspace, withoutWorkspace } from "../workspaceLink.js";
import { Button } from "./Button.js";
import { Icon } from "./Icon.js";
import { LoadingIndicator } from "./LoadingIndicator.js";
import { SessionCard, SessionPage } from "./SessionPage.js";

export interface WorkspaceLinkGateProps {
  readonly children?: ReactNode;
  /** The workspace that is current for the user, or null. */
  readonly currentWorkspaceId: string | null;
  /** The IDs of all workspaces of the user. */
  readonly workspaceIds: readonly string[];
  /** Makes a workspace current. The gate waits for it. */
  readonly select: (workspaceId: string) => Promise<void>;
  /** The app address (path, query, and hash). Default: `window.location`. */
  readonly location?: string;
  /** Replaces the address. Default: `history.replaceState`. */
  readonly replace?: (path: string) => void;
  /** Shown while the workspace opens. Default: a loading indicator. */
  readonly loading?: ReactNode;
  readonly loadingLabel?: string;
  readonly title?: ReactNode;
  readonly failedTitle?: ReactNode;
  readonly continueLabel?: ReactNode;
}

function windowLocation(): string {
  if (typeof window === "undefined") return "";
  const { hash, pathname, search } = window.location;
  return pathname + search + hash;
}

function replaceWindowLocation(path: string): void {
  window.history.replaceState(window.history.state, "", path);
}

function keepCurrent(): Promise<void> {
  return Promise.resolve();
}

async function openWorkspace(
  workspaceId: string,
  select: (workspaceId: string) => Promise<void>,
  isActive: () => boolean,
  opened: () => void,
  failed: () => void,
): Promise<void> {
  try {
    await select(workspaceId);
  } catch {
    if (isActive()) failed();
    return;
  }
  if (isActive()) opened();
}

interface OpenStepProps {
  readonly workspaceId: string;
  readonly select: (workspaceId: string) => Promise<void>;
  readonly onOpened: () => void;
  readonly onFailed: () => void;
  readonly children: ReactNode;
}

function OpenStep({
  children,
  onFailed,
  onOpened,
  select,
  workspaceId,
}: OpenStepProps) {
  const open = useEffectEvent((isActive: () => boolean) =>
    openWorkspace(workspaceId, select, isActive, onOpened, onFailed),
  );
  useEffect(() => {
    let active = true;
    void open(() => active);
    return () => {
      active = false;
    };
  }, []);
  return children;
}

/**
 * Opens an app link in the workspace that its `workspace` query parameter
 * names, then removes the parameter from the address.
 *
 * When the user is a member, the gate makes that workspace current and waits
 * before it shows its children. Otherwise it shows a no-access state with one
 * button that continues in the current workspace. Links without the
 * parameter show the children at once.
 */
export function WorkspaceLinkGate({
  children,
  continueLabel = "Continue",
  currentWorkspaceId,
  failedTitle = "This workspace did not open",
  loading,
  loadingLabel = "Opening workspace",
  location,
  replace = replaceWindowLocation,
  select,
  title = "No access to this workspace",
  workspaceIds,
}: WorkspaceLinkGateProps) {
  const address = location ?? windowLocation();
  const [handled, setHandled] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const requested = requestedWorkspace(address);
  if (requested === null || handled === address) return children;

  const finish = () => {
    replace(withoutWorkspace(address));
    setHandled(address);
  };
  if (failed !== address && workspaceIds.includes(requested)) {
    return (
      <OpenStep
        key={address}
        onFailed={() => {
          setFailed(address);
        }}
        onOpened={finish}
        select={requested === currentWorkspaceId ? keepCurrent : select}
        workspaceId={requested}
      >
        {loading ?? (
          <SessionPage>
            <LoadingIndicator label={loadingLabel} />
          </SessionPage>
        )}
      </OpenStep>
    );
  }
  return (
    <SessionPage>
      <SessionCard
        actions={<Button onClick={finish}>{continueLabel}</Button>}
        icon={<Icon name="lock" size={23} />}
        role={failed === address ? "alert" : undefined}
        title={failed === address ? failedTitle : title}
      />
    </SessionPage>
  );
}
