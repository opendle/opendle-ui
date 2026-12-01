import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useId, useMemo, useState } from "react";
import { mcpConnectGuideLabels, } from "./agentLabels.js";
import { Card } from "./Card.js";
import { classes } from "./classes.js";
import { CodeSnippet } from "./CodeSnippet.js";
import { Icon } from "./Icon.js";
import { mcpClientGuides, mcpClientIds, mcpTokenVariable, } from "./mcpClients.js";
import { ProviderIcon } from "./ProviderIcon.js";
import { Section } from "./Section.js";
import { SegmentedControl } from "./SegmentedControl.js";
import { TabPanel, Tabs } from "./Tabs.js";
function ClientMark({ guide }) {
    return (_jsx("span", { className: "od-mcp-client-mark", "data-monogram": !guide.mark || undefined, children: guide.mark ? (_jsx(ProviderIcon, { provider: guide.mark, size: 22 })) : (_jsx("span", { "aria-hidden": "true", children: guide.name.slice(0, 1) })) }));
}
/**
 * A web page opens in a new tab. An application link, for example
 * `cursor://`, opens the application and keeps the page.
 */
function StepLink({ link }) {
    const web = /^https?:/i.test(link.href);
    return (_jsxs("a", { className: "od-button od-button-primary od-mcp-step-link", "data-size": "small", href: link.href, ...(web ? { rel: "noreferrer", target: "_blank" } : {}), children: [link.label, web ? _jsx(Icon, { name: "external-link", size: 14 }) : null] }));
}
function Step({ labels, step, }) {
    return (_jsxs(_Fragment, { children: [_jsx("p", { className: "od-mcp-step-text", children: step.text }), step.link === undefined ? null : _jsx(StepLink, { link: step.link }), step.code === undefined ? null : (_jsx(CodeSnippet, { ...(step.code.caption === undefined
                    ? {}
                    : { caption: step.code.caption }), copiedLabel: labels.copied, copyLabel: labels.copy, shell: step.code.shell === true, value: step.code.value }))] }));
}
function Steps({ labels, steps, }) {
    const [only] = steps;
    if (steps.length === 1 && only !== undefined) {
        return (_jsx("div", { className: "od-mcp-steps", "data-single": "true", children: _jsx(Step, { labels: labels, step: only }) }));
    }
    return (_jsx("ol", { className: "od-mcp-steps", children: steps.map((step) => (_jsx("li", { children: _jsx(Step, { labels: labels, step: step }) }, step.id))) }));
}
/**
 * The server URL of a remote MCP server, then the steps for each agent
 * client: OAuth sign-in first, then an API token where the client can send
 * one.
 */
export function McpConnectGuide({ apiToken = null, className, clients = mcpClientIds, help, labels: labelChanges, productName, serverName, serverUrl, tokenVariable, }) {
    const idBase = useId();
    const labels = useMemo(() => ({ ...mcpConnectGuideLabels, ...labelChanges }), [labelChanges]);
    const guides = useMemo(() => {
        const all = mcpClientGuides({
            otherName: labels.other,
            productName,
            serverName,
            serverUrl,
            token: apiToken ?? labels.tokenPlaceholder,
            tokenVariable: tokenVariable ?? mcpTokenVariable(serverName),
        });
        return clients.flatMap((id) => all.filter((guide) => guide.id === id));
    }, [
        apiToken,
        clients,
        labels,
        productName,
        serverName,
        serverUrl,
        tokenVariable,
    ]);
    const [chosen, setChosen] = useState(null);
    const [method, setMethod] = useState("sign-in");
    const guide = guides.find((item) => item.id === chosen) ?? guides[0];
    const tabs = useMemo(() => guides.map((item) => ({
        id: item.id,
        label: (_jsxs(_Fragment, { children: [_jsx(ClientMark, { guide: item }), _jsx("span", { className: "od-mcp-client-name", children: item.name })] })),
    })), [guides]);
    if (guide === undefined)
        return null;
    const tokenSteps = guide.token;
    const shown = tokenSteps === null ? "sign-in" : method;
    let methodChoice = (_jsx("span", { className: "od-mcp-method-note", children: labels.signInOnly }));
    if (tokenSteps !== null) {
        methodChoice = (_jsx(SegmentedControl, { label: labels.method, onChange: setMethod, options: [
                { value: "sign-in", label: labels.signIn },
                { value: "token", label: labels.apiToken },
            ], size: "small", value: method }));
    }
    return (_jsx(Section, { className: classes("od-mcp-guide", className), ...(help === undefined ? {} : { help }), title: labels.title, children: _jsxs(Card, { className: "od-mcp-guide-card", children: [_jsxs("div", { className: "od-mcp-server", children: [_jsx("span", { className: "od-mcp-server-label", children: labels.serverUrl }), _jsx(CodeSnippet, { copiedLabel: labels.copied, copyLabel: labels.copy, value: serverUrl })] }), _jsx(Tabs, { className: "od-mcp-clients", idBase: idBase, items: tabs, label: labels.clients, onChange: setChosen, value: guide.id }), _jsxs(TabPanel, { className: "od-mcp-panel", id: guide.id, idBase: idBase, children: [_jsxs("div", { className: "od-mcp-panel-heading", children: [_jsx(ClientMark, { guide: guide }), _jsxs("span", { className: "od-mcp-panel-title", children: [_jsx("strong", { children: guide.name }), guide.detail === undefined ? null : _jsx("span", { children: guide.detail })] }), methodChoice] }), shown === "token" && apiToken !== null ? (_jsxs("p", { className: "od-mcp-token-note", children: [_jsx(Icon, { name: "key", size: 14 }), labels.tokenIncluded] })) : null, _jsx(Steps
                        // A new list for a new client or method starts at its first step.
                        , { labels: labels, steps: shown === "token" && tokenSteps !== null
                                ? tokenSteps
                                : guide.signIn }, `${guide.id}-${shown}`)] })] }) }));
}
//# sourceMappingURL=McpConnectGuide.js.map