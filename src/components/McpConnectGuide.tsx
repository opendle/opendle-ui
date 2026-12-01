import { useId, useMemo, useState, type ReactNode } from "react";

import {
  mcpConnectGuideLabels,
  type McpConnectGuideLabels,
} from "./agentLabels.js";
import { Card } from "./Card.js";
import { classes } from "./classes.js";
import { CodeSnippet } from "./CodeSnippet.js";
import { Icon } from "./Icon.js";
import {
  mcpClientGuides,
  mcpClientIds,
  mcpTokenVariable,
  type McpClientGuide,
  type McpClientId,
  type McpGuideLink,
  type McpGuideStep,
} from "./mcpClients.js";
import { ProviderIcon } from "./ProviderIcon.js";
import { Section, type SectionHelp } from "./Section.js";
import { SegmentedControl } from "./SegmentedControl.js";
import { TabPanel, Tabs } from "./Tabs.js";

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

type Method = "sign-in" | "token";

function ClientMark({ guide }: { readonly guide: McpClientGuide }) {
  return (
    <span
      className="od-mcp-client-mark"
      data-monogram={!guide.mark || undefined}
    >
      {guide.mark ? (
        <ProviderIcon provider={guide.mark} size={22} />
      ) : (
        <span aria-hidden="true">{guide.name.slice(0, 1)}</span>
      )}
    </span>
  );
}

/**
 * A web page opens in a new tab. An application link, for example
 * `cursor://`, opens the application and keeps the page.
 */
function StepLink({ link }: { readonly link: McpGuideLink }) {
  const web = /^https?:/i.test(link.href);
  return (
    <a
      className="od-button od-button-primary od-mcp-step-link"
      data-size="small"
      href={link.href}
      {...(web ? { rel: "noreferrer", target: "_blank" } : {})}
    >
      {link.label}
      {web ? <Icon name="external-link" size={14} /> : null}
    </a>
  );
}

function Step({
  labels,
  step,
}: {
  readonly labels: McpConnectGuideLabels;
  readonly step: McpGuideStep;
}) {
  return (
    <>
      <p className="od-mcp-step-text">{step.text}</p>
      {step.link === undefined ? null : <StepLink link={step.link} />}
      {step.code === undefined ? null : (
        <CodeSnippet
          {...(step.code.caption === undefined
            ? {}
            : { caption: step.code.caption })}
          copiedLabel={labels.copied}
          copyLabel={labels.copy}
          shell={step.code.shell === true}
          value={step.code.value}
        />
      )}
    </>
  );
}

function Steps({
  labels,
  steps,
}: {
  readonly labels: McpConnectGuideLabels;
  readonly steps: readonly McpGuideStep[];
}) {
  const [only] = steps;
  if (steps.length === 1 && only !== undefined) {
    return (
      <div className="od-mcp-steps" data-single="true">
        <Step labels={labels} step={only} />
      </div>
    );
  }
  return (
    <ol className="od-mcp-steps">
      {steps.map((step) => (
        <li key={step.id}>
          <Step labels={labels} step={step} />
        </li>
      ))}
    </ol>
  );
}

/**
 * The server URL of a remote MCP server, then the steps for each agent
 * client: OAuth sign-in first, then an API token where the client can send
 * one.
 */
export function McpConnectGuide({
  apiToken = null,
  className,
  clients = mcpClientIds,
  help,
  labels: labelChanges,
  productName,
  serverName,
  serverUrl,
  tokenVariable,
}: McpConnectGuideProps) {
  const idBase = useId();
  const labels = useMemo(
    () => ({ ...mcpConnectGuideLabels, ...labelChanges }),
    [labelChanges],
  );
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
  const [chosen, setChosen] = useState<McpClientId | null>(null);
  const [method, setMethod] = useState<Method>("sign-in");
  const guide = guides.find((item) => item.id === chosen) ?? guides[0];
  const tabs = useMemo(
    () =>
      guides.map((item) => ({
        id: item.id,
        label: (
          <>
            <ClientMark guide={item} />
            <span className="od-mcp-client-name">{item.name}</span>
          </>
        ),
      })),
    [guides],
  );
  if (guide === undefined) return null;
  const tokenSteps = guide.token;
  const shown: Method = tokenSteps === null ? "sign-in" : method;
  let methodChoice: ReactNode = (
    <span className="od-mcp-method-note">{labels.signInOnly}</span>
  );
  if (tokenSteps !== null) {
    methodChoice = (
      <SegmentedControl
        label={labels.method}
        onChange={setMethod}
        options={[
          { value: "sign-in", label: labels.signIn },
          { value: "token", label: labels.apiToken },
        ]}
        size="small"
        value={method}
      />
    );
  }
  return (
    <Section
      className={classes("od-mcp-guide", className)}
      {...(help === undefined ? {} : { help })}
      title={labels.title}
    >
      <Card className="od-mcp-guide-card">
        <div className="od-mcp-server">
          <span className="od-mcp-server-label">{labels.serverUrl}</span>
          <CodeSnippet
            copiedLabel={labels.copied}
            copyLabel={labels.copy}
            value={serverUrl}
          />
        </div>
        <Tabs
          className="od-mcp-clients"
          idBase={idBase}
          items={tabs}
          label={labels.clients}
          onChange={setChosen}
          value={guide.id}
        />
        <TabPanel className="od-mcp-panel" id={guide.id} idBase={idBase}>
          <div className="od-mcp-panel-heading">
            <ClientMark guide={guide} />
            <span className="od-mcp-panel-title">
              <strong>{guide.name}</strong>
              {guide.detail === undefined ? null : <span>{guide.detail}</span>}
            </span>
            {methodChoice}
          </div>
          {shown === "token" && apiToken !== null ? (
            <p className="od-mcp-token-note">
              <Icon name="key" size={14} />
              {labels.tokenIncluded}
            </p>
          ) : null}
          <Steps
            // A new list for a new client or method starts at its first step.
            key={`${guide.id}-${shown}`}
            labels={labels}
            steps={
              shown === "token" && tokenSteps !== null
                ? tokenSteps
                : guide.signIn
            }
          />
        </TabPanel>
      </Card>
    </Section>
  );
}
