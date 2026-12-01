import { useId, type ReactNode } from "react";

import { classes } from "./classes.js";
import { Icon } from "./Icon.js";

export interface SectionHelp {
  readonly href: string;
  readonly label: string;
}

export interface SectionProps {
  readonly title: ReactNode;
  readonly actions?: ReactNode;
  /** An external documentation link shown as a quiet icon next to the title. */
  readonly help?: SectionHelp;
  readonly children: ReactNode;
  readonly className?: string;
  /** A fragment target, for example `notifications` for `#notifications`. */
  readonly id?: string;
}

/** A titled part of a page. */
export function Section({
  actions,
  children,
  className,
  help,
  id,
  title,
}: SectionProps) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className={classes("od-section", className)}
      id={id}
    >
      <div className="od-section-heading">
        {help === undefined ? (
          <h2 id={headingId}>{title}</h2>
        ) : (
          <div className="od-section-title">
            <h2 id={headingId}>{title}</h2>
            <a
              aria-label={help.label}
              className="od-icon-button od-section-help"
              href={help.href}
              rel="noreferrer"
              target="_blank"
              title={help.label}
            >
              <Icon name="help" size={16} />
            </a>
          </div>
        )}
        {actions}
      </div>
      {children}
    </section>
  );
}
