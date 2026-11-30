import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
/** The agent clients that `McpConnectGuide` explains. */
export const mcpClientIds = [
    "claude",
    "claude-code",
    "codex",
    "chatgpt",
    "antigravity",
    "cursor",
    "vscode",
    "other",
];
function json(value) {
    return JSON.stringify(value, null, 2);
}
/** The environment variable for the API token of a server key. */
export function mcpTokenVariable(serverName) {
    const stem = serverName.toUpperCase().replace(/[^A-Z0-9]+/g, "_");
    return `${stem.replace(/^_+|_+$/g, "") || "MCP"}_API_KEY`;
}
/** The steps of each client, with the server URL in each link and code. */
export function mcpClientGuides({ otherName, productName, serverName, serverUrl, token, tokenVariable, }) {
    const name = _jsx("code", { children: serverName });
    const approve = {
        id: "approve",
        text: `Approve the access in ${productName}.`,
    };
    const exportToken = {
        id: "variable",
        text: "Set the API token in your shell profile.",
        code: { value: `export ${tokenVariable}="${token}"`, shell: true },
    };
    const bearer = `Bearer ${token}`;
    const claudeCode = `claude mcp add --transport http --scope user ${serverName} ${serverUrl}`;
    const codexAdd = `codex mcp add ${serverName} --url ${serverUrl}`;
    const antigravityFile = "~/.gemini/config/mcp_config.json";
    const cursorConfig = btoa(JSON.stringify({ url: serverUrl }));
    const vscodeLink = `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: serverName, type: "http", url: serverUrl }))}`;
    const urlStep = {
        id: "url",
        text: "Add a remote MCP server with this URL and Streamable HTTP.",
        code: { value: serverUrl },
    };
    return [
        {
            id: "claude",
            name: "Claude",
            mark: "claude",
            detail: "claude.ai and Claude Desktop",
            signIn: [
                {
                    id: "add",
                    text: `Add ${productName} as a custom connector.`,
                    link: {
                        href: `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=${encodeURIComponent(productName)}&connectorUrl=${encodeURIComponent(serverUrl)}`,
                        label: "Add to Claude",
                    },
                },
                { id: "connect", text: "Select Add, then select Connect." },
                approve,
            ],
            token: null,
        },
        {
            id: "claude-code",
            name: "Claude Code",
            mark: "claude-code",
            signIn: [
                {
                    id: "add",
                    text: "Add the server.",
                    code: { value: claudeCode, shell: true },
                },
                {
                    id: "sign-in",
                    text: (_jsxs(_Fragment, { children: ["In Claude Code, run ", _jsx("code", { children: "/mcp" }), " and authenticate ", name, "."] })),
                },
                approve,
            ],
            token: [
                {
                    id: "add",
                    text: "Add the server with the API token.",
                    code: {
                        value: `${claudeCode} --header "Authorization: ${bearer}"`,
                        shell: true,
                    },
                },
            ],
        },
        {
            id: "codex",
            name: "Codex",
            mark: "openai",
            detail: "CLI, IDE extension and app",
            signIn: [
                {
                    id: "add",
                    text: "Add the server.",
                    code: { value: codexAdd, shell: true },
                },
                {
                    id: "sign-in",
                    text: "Sign in.",
                    code: { value: `codex mcp login ${serverName}`, shell: true },
                },
                approve,
            ],
            token: [
                exportToken,
                {
                    id: "add",
                    text: "Add the server.",
                    code: {
                        value: `${codexAdd} --bearer-token-env-var ${tokenVariable}`,
                        shell: true,
                    },
                },
            ],
        },
        {
            id: "chatgpt",
            name: "ChatGPT",
            mark: "openai",
            signIn: [
                {
                    id: "open",
                    text: "Open the plugins of ChatGPT.",
                    link: { href: "https://chatgpt.com/plugins", label: "Open ChatGPT" },
                },
                { id: "add", text: "Select +, then select Add custom MCP server." },
                {
                    id: "url",
                    text: `Enter the name ${productName} and this URL. Select OAuth.`,
                    code: { value: serverUrl },
                },
                approve,
            ],
            token: null,
        },
        {
            id: "antigravity",
            name: "Antigravity",
            mark: null,
            signIn: [
                {
                    id: "add",
                    text: _jsxs(_Fragment, { children: ["Add ", name, " to the MCP servers."] }),
                    code: {
                        value: json({ mcpServers: { [serverName]: { serverUrl } } }),
                        caption: antigravityFile,
                    },
                },
                {
                    id: "sign-in",
                    text: "In Antigravity, open Customizations > Installed > MCP Servers and select Authenticate.",
                },
                approve,
            ],
            token: [
                {
                    id: "add",
                    text: _jsxs(_Fragment, { children: ["Add ", name, " with the API token to the MCP servers."] }),
                    code: {
                        value: json({
                            mcpServers: {
                                [serverName]: {
                                    serverUrl,
                                    headers: { Authorization: bearer },
                                },
                            },
                        }),
                        caption: antigravityFile,
                    },
                },
            ],
        },
        {
            id: "cursor",
            name: "Cursor",
            mark: "cursor",
            signIn: [
                {
                    id: "add",
                    text: _jsxs(_Fragment, { children: ["Install ", name, " in Cursor."] }),
                    link: {
                        href: `cursor://anysphere.cursor-deeplink/mcp/install?name=${encodeURIComponent(serverName)}&config=${cursorConfig}`,
                        label: "Add to Cursor",
                    },
                },
                {
                    id: "sign-in",
                    text: _jsxs(_Fragment, { children: ["In the MCP settings of Cursor, connect ", name, "."] }),
                },
                approve,
            ],
            token: [
                exportToken,
                {
                    id: "add",
                    text: _jsxs(_Fragment, { children: ["Add ", name, " to the MCP servers."] }),
                    code: {
                        value: json({
                            mcpServers: {
                                [serverName]: {
                                    url: serverUrl,
                                    headers: {
                                        Authorization: `Bearer \${env:${tokenVariable}}`,
                                    },
                                },
                            },
                        }),
                        caption: "~/.cursor/mcp.json",
                    },
                },
            ],
        },
        {
            id: "vscode",
            name: "VS Code",
            mark: "vscode",
            signIn: [
                {
                    id: "add",
                    text: _jsxs(_Fragment, { children: ["Install ", name, " in VS Code."] }),
                    link: {
                        href: `https://vscode.dev/redirect?url=${encodeURIComponent(vscodeLink)}`,
                        label: "Add to VS Code",
                    },
                },
                { id: "sign-in", text: "Allow the sign-in when VS Code asks." },
                approve,
            ],
            token: [
                {
                    id: "add",
                    text: (_jsxs(_Fragment, { children: ["Add ", name, " to the workspace. VS Code asks for the API token when the server starts."] })),
                    code: {
                        value: json({
                            inputs: [
                                {
                                    type: "promptString",
                                    id: `${serverName}-token`,
                                    description: `${productName} API token`,
                                    password: true,
                                },
                            ],
                            servers: {
                                [serverName]: {
                                    type: "http",
                                    url: serverUrl,
                                    headers: {
                                        Authorization: `Bearer \${input:${serverName}-token}`,
                                    },
                                },
                            },
                        }),
                        caption: ".vscode/mcp.json",
                    },
                },
            ],
        },
        {
            id: "other",
            name: otherName,
            mark: "mcp",
            signIn: [
                urlStep,
                {
                    id: "sign-in",
                    text: "Select OAuth. The client registers itself with OAuth 2.1 dynamic client registration.",
                },
                approve,
            ],
            token: [
                urlStep,
                {
                    id: "header",
                    text: "Send the API token in this request header.",
                    code: { value: `Authorization: ${bearer}` },
                },
            ],
        },
    ];
}
//# sourceMappingURL=mcpClients.js.map