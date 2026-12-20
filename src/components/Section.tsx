import { useId, type MouseEvent, type ReactNode } from "react";

import { classes } from "./classes.js";
import { Icon } from "./Icon.js";

export interface SectionHelp {
  readonly href: string;
  readonly label: string;
}

export interface SectionProps {
  readonly title: ReactNode;
  /** When set, the section heading links to this path. */
  readonly titleHref?: string;
  /** Optional click handler for client-side navigation when `titleHref` is set. */
  readonly onTitleClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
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
  onTitleClick,
  title,
  titleHref,
}: SectionProps) {
  const headingId = useId();
  const heading = (
    <h2 id={headingId}>
      {titleHref === undefined ? (
        title
      ) : (
        <a className="od-section-link" href={titleHref} onClick={onTitleClick}>
          <span>{title}</span>
          <Icon
            className="od-section-link-icon"
            name="chevron-right"
            size={18}
          />
        </a>
      )}
    </h2>
  );
  return (
    <section
      aria-labelledby={headingId}
      className={classes("od-section", className)}
      id={id}
    >
      <div className="od-section-heading">
        {help === undefined ? (
          heading
        ) : (
          <div className="od-section-title">
            {heading}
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
