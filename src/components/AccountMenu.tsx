import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";

import { classes } from "./classes.js";
import { Icon } from "./Icon.js";

export interface AccountMenuItem {
  readonly id: string;
  readonly label: string;
  readonly icon?: ReactNode;
  /** A second line below the label, for example who sent an invitation. */
  readonly detail?: string;
  /** Mark the selected entry of a section of choices. */
  readonly current?: boolean;
  /** Open a link in place of calling `onSelect`. External `http(s)` links open in a new tab. */
  readonly href?: string;
  readonly onSelect?: () => void;
}

export interface AccountMenuSection {
  readonly id: string;
  /** The accessible name of the section. */
  readonly label?: string;
  readonly items: readonly AccountMenuItem[];
}

/**
 * A small value on the card that is a link of its own, for example the
 * credits that are left. It shows only while the name shows.
 */
export interface AccountMenuBadge {
  /** The short value, for example `1.2k`. */
  readonly text: string;
  /** The accessible name and the tooltip, for example `1,234 credits left`. */
  readonly label: string;
  readonly href: string;
  /** `warning` when the value is low, `danger` when nothing is left. */
  readonly tone?: "neutral" | "warning" | "danger";
  readonly onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
}

export interface AccountMenuProps {
  /** An `Avatar` element. */
  readonly avatar: ReactNode;
  readonly name: string;
  readonly sections: readonly AccountMenuSection[];
  readonly className?: string;
  /** Use a card trigger and open the menu below it. */
  readonly appearance?: "account" | "workspace";
  readonly detail?: string;
  readonly label?: string;
  /**
   * A count badge on the trigger, for example open invitations. Zero shows
   * no badge.
   */
  readonly count?: number;
  /** The accessible text of the count, for example `2 invitations`. */
  readonly countLabel?: string;
  /** A link beside the name, outside the menu button. */
  readonly badge?: AccountMenuBadge;
}

const itemSelector = '[role="menuitem"], [role="menuitemradio"]';

/**
 * The signed-in person at the end of the application sidebar. A press opens
 * a menu with the actions of the account.
 */
export function AccountMenu({
  avatar,
  appearance = "account",
  badge,
  className,
  count = 0,
  countLabel,
  detail,
  label,
  name,
  sections,
}: AccountMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const close = useCallback((restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) buttonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const outside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        rootRef.current?.contains(event.target) !== true
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
    };
  }, [open]);

  const focusFirst = useCallback((menu: HTMLDivElement | null) => {
    menu?.querySelector<HTMLElement>(itemSelector)?.focus();
  }, []);

  function move(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close(true);
      return;
    }
    if (event.key === "Tab") {
      setOpen(false);
      return;
    }
    const items = [
      ...event.currentTarget.querySelectorAll<HTMLElement>(itemSelector),
    ];
    const index = items.indexOf(document.activeElement as HTMLElement);
    const last = items.length - 1;
    const target =
      event.key === "ArrowDown"
        ? index >= last
          ? 0
          : index + 1
        : event.key === "ArrowUp"
          ? index <= 0
            ? last
            : index - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (target === null) return;
    event.preventDefault();
    items[target]?.focus();
  }

  // One item is in the tab order (a roving tab stop), so that a long list
  // that scrolls can be reached with the keyboard.
  const items = open ? sections.flatMap((section) => section.items) : [];
  const stop = items.find((item) => item.current === true) ?? items[0];
  const counted = count > 0 && countLabel !== undefined;
  const accessibleName =
    label === undefined || !counted ? label : `${label} (${countLabel})`;
  return (
    <div
      className={classes("od-account", className)}
      data-appearance={appearance}
      data-badge={badge === undefined ? undefined : "true"}
      ref={rootRef}
    >
      <button
        aria-controls={open ? menuId : undefined}
        aria-expanded={open}
        aria-haspopup="menu"
        className="od-account-menu"
        onClick={() => {
          setOpen((value) => !value);
        }}
        ref={buttonRef}
        title={name}
        type="button"
      >
        {avatar}
        {accessibleName === undefined ? null : (
          <span className="od-visually-hidden">{accessibleName}</span>
        )}
        <span className="od-navigation-label">
          <strong aria-hidden={label?.includes(name) ? true : undefined}>
            {name}
          </strong>
          {detail === undefined ? null : <small>{detail}</small>}
        </span>
        {count > 0 ? (
          <span aria-hidden={counted || undefined} className="od-count">
            {count}
          </span>
        ) : null}
        <Icon className="od-account-chevron" name="chevron-down" size={15} />
      </button>
      {badge === undefined ? null : (
        <a
          aria-label={badge.label}
          className="od-account-badge"
          data-tone={badge.tone ?? "neutral"}
          href={badge.href}
          onClick={badge.onClick}
          title={badge.label}
        >
          {badge.text}
        </a>
      )}
      {open ? (
        <div
          aria-label={name}
          className="od-account-popup"
          id={menuId}
          onKeyDown={move}
          ref={focusFirst}
          role="menu"
          tabIndex={-1}
        >
          {sections.map((section) => (
            <fieldset
              aria-label={section.label}
              className="od-account-section"
              key={section.id}
            >
              {section.label === undefined ? null : (
                <span aria-hidden="true" className="od-account-section-label">
                  {section.label}
                </span>
              )}
              {section.items.map((item) => {
                const body = (
                  <>
                    {item.icon}
                    {item.detail === undefined ? (
                      <span>{item.label}</span>
                    ) : (
                      <span className="od-account-item-text">
                        <span>{item.label}</span>
                        <small>{item.detail}</small>
                      </span>
                    )}
                    {item.current === true ? (
                      <Icon
                        className="od-account-item-check"
                        name="check"
                        size={15}
                      />
                    ) : null}
                  </>
                );
                if (item.href !== undefined) {
                  const external = /^https?:/i.test(item.href);
                  return (
                    <a
                      className="od-account-item"
                      href={item.href}
                      key={item.id}
                      onClick={() => {
                        close(false);
                        item.onSelect?.();
                      }}
                      {...(external
                        ? { rel: "noreferrer", target: "_blank" }
                        : {})}
                      role="menuitem"
                      tabIndex={item === stop ? 0 : -1}
                    >
                      {body}
                      {external ? (
                        <Icon
                          className="od-account-item-external"
                          name="external-link"
                          size={14}
                        />
                      ) : null}
                    </a>
                  );
                }
                return (
                  <button
                    aria-checked={item.current}
                    className="od-account-item"
                    key={item.id}
                    onClick={() => {
                      close(true);
                      item.onSelect?.();
                    }}
                    role={
                      item.current === undefined ? "menuitem" : "menuitemradio"
                    }
                    tabIndex={item === stop ? 0 : -1}
                    type="button"
                  >
                    {body}
                  </button>
                );
              })}
            </fieldset>
          ))}
        </div>
      ) : null}
    </div>
  );
}
