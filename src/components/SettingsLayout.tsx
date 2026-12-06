import {
  useId,
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type ReactNode,
} from "react";

import { classes } from "./classes.js";

export interface SettingsNavigationItem {
  /** Unique in all groups. */
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly icon: ReactNode;
}

export interface SettingsNavigationGroup {
  readonly id: string;
  readonly label: string;
  readonly items: readonly SettingsNavigationItem[];
}

export interface SettingsLayoutProps {
  /** The page heading above the navigation, for example `Settings`. */
  readonly title?: ReactNode;
  /** The accessible name of the section navigation. */
  readonly label: string;
  readonly groups: readonly SettingsNavigationGroup[];
  /** The `id` of the item of the open section. */
  readonly current: string;
  /** A click on a section link, for example for the router of the host. */
  readonly onNavigate?: (event: MouseEvent<HTMLAnchorElement>) => void;
  /** `default` keeps content to a readable 60rem column; `wide` fills the space. */
  readonly contentWidth?: "default" | "wide";
  readonly children: ReactNode;
  readonly className?: string;
}

/**
 * A settings area: a section navigation in groups, then the open section.
 * The navigation is a column beside the section in a wide container and a
 * row that scrolls horizontally above it in a narrow container.
 */
export function SettingsLayout({
  children,
  className,
  contentWidth = "default",
  current,
  groups,
  label,
  onNavigate,
  title,
}: SettingsLayoutProps) {
  const baseId = useId();
  const navigation = useRef<HTMLElement>(null);

  // In the row, the link of the open section stays in view.
  useLayoutEffect(() => {
    const element = navigation.current;
    const link = element?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!element || !link || element.scrollWidth <= element.clientWidth) return;
    const offset =
      link.getBoundingClientRect().left -
      element.getBoundingClientRect().left +
      element.scrollLeft;
    element.scrollLeft = offset - (element.clientWidth - link.offsetWidth) / 2;
  }, [current]);

  return (
    <div className={classes("od-settings-layout", className)}>
      <div className="od-settings-frame">
        <div className="od-settings-aside">
          {title == null ? null : (
            <h1 className="od-settings-title">{title}</h1>
          )}
          <nav
            aria-label={label}
            className="od-settings-navigation"
            ref={navigation}
          >
            {groups.map((group) => {
              const headingId = `${baseId}-${group.id}`;
              return (
                <div className="od-settings-navigation-group" key={group.id}>
                  <span
                    className="od-settings-navigation-heading"
                    id={headingId}
                  >
                    {group.label}
                  </span>
                  <ul aria-labelledby={headingId}>
                    {group.items.map((item) => (
                      <li key={item.id}>
                        <a
                          aria-current={
                            item.id === current ? "page" : undefined
                          }
                          className="od-settings-navigation-link"
                          href={item.href}
                          onClick={onNavigate}
                        >
                          {item.icon}
                          <span>{item.label}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </nav>
        </div>
        <div
          className="od-settings-content"
          data-width={contentWidth === "wide" ? "wide" : undefined}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
