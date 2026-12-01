import { type McpConnectGuideLabels } from "./agentLabels.js";
import { type McpClientId } from "./mcpClients.js";
import { type SectionHelp } from "./Section.js";
export interface McpConnectGuideProps {
    /** The URL of the Streamable HTTP endpoint. */
    readonly serverUrl: string;
    /** The server key in commands and files, for example `popster`. */
    readonly serverName: string;
    /** The product name that the user sees, for example `Popster`. */
    readonly productName: string;
    /**
     * A new API token to put in the code. The component does not store it.
     * Without it, the code shows `labels.tokenPlaceholder`.
     */
    readonly apiToken?: string | null;
    /** The environment variable of the token. The default comes from `serverName`. */
    readonly tokenVariable?: string;
    /** The clients to show, in this order. The default is all clients. */
    readonly clients?: readonly McpClientId[];
    readonly labels?: Partial<McpConnectGuideLabels>;
    readonly help?: SectionHelp;
    readonly className?: string;
}
/**
 * The server URL of a remote MCP server, then the steps for each agent
 * client: OAuth sign-in first, then an API token where the client can send
 * one.
 */
export declare function McpConnectGuide({ apiToken, className, clients, help, labels: labelChanges, productName, serverName, serverUrl, tokenVariable, }: McpConnectGuideProps): import("react").JSX.Element | null;
//# sourceMappingURL=McpConnectGuide.d.ts.map