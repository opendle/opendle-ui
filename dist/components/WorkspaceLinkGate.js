import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useEffectEvent, useState } from "react";
import { requestedWorkspace, withoutWorkspace } from "../workspaceLink.js";
import { Button } from "./Button.js";
import { Icon } from "./Icon.js";
import { LoadingIndicator } from "./LoadingIndicator.js";
import { SessionCard, SessionPage } from "./SessionPage.js";
function windowLocation() {
    if (typeof window === "undefined")
        return "";
    const { hash, pathname, search } = window.location;
    return pathname + search + hash;
}
function replaceWindowLocation(path) {
    window.history.replaceState(window.history.state, "", path);
}
function keepCurrent() {
    return Promise.resolve();
}
async function openWorkspace(workspaceId, select, isActive, opened, failed) {
    try {
        await select(workspaceId);
    }
    catch {
        if (isActive())
            failed();
        return;
    }
    if (isActive())
        opened();
}
function OpenStep({ children, onFailed, onOpened, select, workspaceId, }) {
    const open = useEffectEvent((isActive) => openWorkspace(workspaceId, select, isActive, onOpened, onFailed));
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
export function WorkspaceLinkGate({ children, continueLabel = "Continue", currentWorkspaceId, failedTitle = "This workspace did not open", loading, loadingLabel = "Opening workspace", location, replace = replaceWindowLocation, select, title = "No access to this workspace", workspaceIds, }) {
    const address = location ?? windowLocation();
    const [handled, setHandled] = useState(null);
    const [failed, setFailed] = useState(null);
    const requested = requestedWorkspace(address);
    if (requested === null || handled === address)
        return children;
    const finish = () => {
        replace(withoutWorkspace(address));
        setHandled(address);
    };
    if (failed !== address && workspaceIds.includes(requested)) {
        return (_jsx(OpenStep, { onFailed: () => {
                setFailed(address);
            }, onOpened: finish, select: requested === currentWorkspaceId ? keepCurrent : select, workspaceId: requested, children: loading ?? (_jsx(SessionPage, { children: _jsx(LoadingIndicator, { label: loadingLabel }) })) }, address));
    }
    return (_jsx(SessionPage, { children: _jsx(SessionCard, { actions: _jsx(Button, { onClick: finish, children: continueLabel }), icon: _jsx(Icon, { name: "lock", size: 23 }), role: failed === address ? "alert" : undefined, title: failed === address ? failedTitle : title }) }));
}
//# sourceMappingURL=WorkspaceLinkGate.js.map