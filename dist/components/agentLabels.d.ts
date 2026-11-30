/** Default English text of the agent connection components. */
export interface McpConnectGuideLabels {
    readonly title: string;
    readonly serverUrl: string;
    /** The accessible name of the client tabs. */
    readonly clients: string;
    /** The accessible name of the sign-in and API token choice. */
    readonly method: string;
    readonly signIn: string;
    readonly apiToken: string;
    /** Shown in place of the choice when a client cannot send a token. */
    readonly signInOnly: string;
    /** Shown in the code in place of a token. */
    readonly tokenPlaceholder: string;
    /** Shown when the code contains `apiToken`. */
    readonly tokenIncluded: string;
    readonly other: string;
    readonly copy: string;
    readonly copied: string;
}
export declare const mcpConnectGuideLabels: McpConnectGuideLabels;
export interface AuthorizationConsentLabels {
    readonly approve: string;
    readonly deny: string;
    /** The text before the host of the return address. */
    readonly returnsTo: string;
}
export declare const authorizationConsentLabels: AuthorizationConsentLabels;
//# sourceMappingURL=agentLabels.d.ts.map