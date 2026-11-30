import type { ReactNode } from "react";
import type { ProviderName } from "./ProviderIcon.js";
/** The agent clients that `McpConnectGuide` explains. */
export declare const mcpClientIds: readonly ["claude", "claude-code", "codex", "chatgpt", "antigravity", "cursor", "vscode", "other"];
export type McpClientId = (typeof mcpClientIds)[number];
/** A web page, or a link that opens an application. */
export interface McpGuideLink {
    readonly href: string;
    readonly label: string;
}
/** One step of a connection: a text, then an optional link or code. */
export interface McpGuideStep {
    /** Unique in the steps of one client and method. */
    readonly id: string;
    readonly text: ReactNode;
    readonly link?: McpGuideLink;
    readonly code?: {
        readonly value: string;
        readonly caption?: string;
        readonly shell?: boolean;
    };
}
export interface McpClientGuide {
    readonly id: McpClientId;
    readonly name: string;
    /** The brand mark, or `null` for the first letter of the name. */
    readonly mark: ProviderName | null;
    /** The apps that share the configuration, if more than one. */
    readonly detail?: string;
    /** The OAuth sign-in steps. */
    readonly signIn: readonly McpGuideStep[];
    /** The API token steps, or `null` when the client cannot send a token. */
    readonly token: readonly McpGuideStep[] | null;
}
export interface McpGuideOptions {
    readonly serverUrl: string;
    /** The server key in commands and files, for example `popster`. */
    readonly serverName: string;
    /** The product name that the user sees, for example `Popster`. */
    readonly productName: string;
    /** The API token, or a placeholder for it. */
    readonly token: string;
    /** The environment variable that holds the API token. */
    readonly tokenVariable: string;
    /** The name of the generic client. */
    readonly otherName: string;
}
/** The environment variable for the API token of a server key. */
export declare function mcpTokenVariable(serverName: string): string;
/** The steps of each client, with the server URL in each link and code. */
export declare function mcpClientGuides({ otherName, productName, serverName, serverUrl, token, tokenVariable, }: McpGuideOptions): readonly McpClientGuide[];
//# sourceMappingURL=mcpClients.d.ts.map