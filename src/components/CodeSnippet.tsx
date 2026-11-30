import type { ReactNode } from "react";

import { classes } from "./classes.js";
import { CopyButton } from "./CopyButton.js";

export interface CodeSnippetProps {
  /** The text to show and to copy, for example a command or a file. */
  readonly value: string;
  /** A name above the code, for example the path of the file. */
  readonly caption?: ReactNode;
  /** Show a `$` prompt before a shell command. The copy omits it. */
  readonly shell?: boolean;
  readonly copyLabel?: string;
  readonly copiedLabel?: string;
  readonly className?: string;
}

/** Code that the user copies, for example a command or a configuration. */
export function CodeSnippet({
  caption,
  className,
  copiedLabel,
  copyLabel,
  shell = false,
  value,
}: CodeSnippetProps) {
  return (
    <figure className={classes("od-code-snippet", className)}>
      {caption === undefined ? null : <figcaption>{caption}</figcaption>}
      <div className="od-code-snippet-body">
        <pre data-shell={shell || undefined}>
          <code>{value}</code>
        </pre>
        <CopyButton
          className="od-code-snippet-copy"
          {...(copiedLabel === undefined ? {} : { copiedLabel })}
          {...(copyLabel === undefined ? {} : { copyLabel })}
          value={value}
        />
      </div>
    </figure>
  );
}
