import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";

import { Dialog } from "./Dialog.js";
import { Icon } from "./Icon.js";
import { LoadingIndicator } from "./LoadingIndicator.js";

export interface QuickSwitcherItem {
  /** Unique in the complete list. */
  readonly id: string;
  readonly label: string;
  /** A muted second line, for example the type and the state. */
  readonly description?: string;
  /** A short tag at the end of the row, for example `Project`. */
  readonly meta?: string;
  readonly href: string;
  /** A square picture. The first letter of the label replaces it on error. */
  readonly imageUrl?: string | null;
}

export interface QuickSwitcherSection {
  readonly id: string;
  readonly label: string;
  readonly items: readonly QuickSwitcherItem[];
}

export interface QuickSwitcherProps {
  readonly open: boolean;
  /** The accessible name of the dialog and of the search input. */
  readonly label: string;
  /** The placeholder. The default is the label. */
  readonly placeholder?: string;
  readonly query: string;
  readonly onQueryChange: (query: string) => void;
  /** Enter in the input. The focus stays in the input. */
  readonly onSearch: (query: string) => void;
  readonly sections: readonly QuickSwitcherSection[];
  readonly loading?: boolean;
  readonly loadingLabel?: string;
  /** Shown when no section has an item and nothing loads. */
  readonly empty?: ReactNode;
  /**
   * A click or Enter on a result. Call `event.preventDefault()` to replace
   * the native navigation, for example with a client-side route change.
   */
  readonly onSelect: (
    item: QuickSwitcherItem,
    event: MouseEvent<HTMLAnchorElement>,
  ) => void;
  readonly onClose: () => void;
}

const OPTION_SELECTOR = "[data-quick-switcher-option]";

function QuickSwitcherPicture({
  imageUrl,
  label,
}: {
  readonly imageUrl: string | null | undefined;
  readonly label: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (imageUrl && failedUrl !== imageUrl) {
    return (
      <img
        alt=""
        className="od-quick-switcher-picture"
        decoding="async"
        loading="lazy"
        onError={() => {
          setFailedUrl(imageUrl);
        }}
        src={imageUrl}
      />
    );
  }
  return (
    <span aria-hidden="true" className="od-quick-switcher-picture">
      {label.trim().slice(0, 1).toUpperCase()}
    </span>
  );
}

function isTypingKey(event: KeyboardEvent<HTMLElement>): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  return event.key.length === 1 || event.key === "Backspace";
}

/**
 * A centred search dialog that jumps to a record. The input has the focus
 * when it opens. The arrow keys move between the input and the results in a
 * loop, Enter in the input starts the search, Enter on a result opens it, and
 * Escape closes the dialog. The host owns the data and the search.
 */
export function QuickSwitcher({
  empty,
  label,
  loading = false,
  loadingLabel = "Searching",
  onClose,
  onQueryChange,
  onSearch,
  onSelect,
  open,
  placeholder,
  query,
  sections,
}: QuickSwitcherProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const headingId = useId();
  const visible = sections.filter((section) => section.items.length > 0);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.nativeEvent.isComposing) return;
    const input = inputRef.current;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.target === input) {
      if (event.key === "Enter") {
        event.preventDefault();
        onSearch(query);
        return;
      }
    } else if (isTypingKey(event)) {
      // Typing on a result goes back to the input and types there.
      input?.focus({ preventScroll: true });
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const options = Array.from(
      resultsRef.current?.querySelectorAll<HTMLElement>(OPTION_SELECTOR) ?? [],
    );
    if (options.length === 0 || input === null) return;
    event.preventDefault();
    const stops = [input, ...options];
    const current = stops.indexOf(event.target as HTMLElement);
    const step = event.key === "ArrowDown" ? 1 : -1;
    const next = stops.at((Math.max(current, 0) + step) % stops.length);
    next?.focus({ preventScroll: true });
    next?.scrollIntoView({ block: "nearest" });
  };

  return (
    <Dialog
      appearance="bare"
      className="od-quick-switcher"
      initialFocusRef={inputRef}
      onClose={onClose}
      open={open}
      title={label}
    >
      {/* react-doctor-disable-next-line react-doctor/no-static-element-interactions -- The keys move the focus between the input and the result links inside this group. */}
      <div className="od-quick-switcher-frame" onKeyDown={handleKeyDown}>
        <div className="od-quick-switcher-search">
          <Icon name="search" size={18} />
          <input
            aria-label={label}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            enterKeyHint="search"
            onChange={(event) => {
              onQueryChange(event.currentTarget.value);
            }}
            placeholder={placeholder ?? label}
            ref={inputRef}
            spellCheck={false}
            type="search"
            value={query}
          />
          {loading ? (
            <LoadingIndicator label={loadingLabel} size="small" />
          ) : null}
        </div>
        {visible.length === 0 && (loading || empty === undefined) ? null : (
          <div
            aria-busy={loading}
            className="od-quick-switcher-results"
            ref={resultsRef}
          >
            {visible.length === 0
              ? empty
              : visible.map((section) => (
                  <section
                    aria-labelledby={`${headingId}-${section.id}`}
                    className="od-quick-switcher-section"
                    key={section.id}
                  >
                    <h3 id={`${headingId}-${section.id}`}>{section.label}</h3>
                    <ul>
                      {section.items.map((item) => (
                        <li key={item.id}>
                          <a
                            className="od-quick-switcher-option"
                            data-quick-switcher-option=""
                            href={item.href}
                            onClick={(event) => {
                              onSelect(item, event);
                            }}
                          >
                            <QuickSwitcherPicture
                              imageUrl={item.imageUrl}
                              label={item.label}
                            />
                            <span className="od-quick-switcher-text">
                              <span className="od-quick-switcher-label">
                                {item.label}
                              </span>
                              {item.description ? (
                                <span className="od-quick-switcher-description">
                                  {item.description}
                                </span>
                              ) : null}
                            </span>
                            {item.meta ? (
                              <span className="od-quick-switcher-meta">
                                {item.meta}
                              </span>
                            ) : null}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
          </div>
        )}
      </div>
    </Dialog>
  );
}

/**
 * Call `onTrigger` for Ctrl+K, or Command+K on a Mac, anywhere in the page,
 * also in a text field. The browser action of the keys does not occur.
 */
export function useQuickSwitcherShortcut(
  onTrigger: () => void,
  key = "k",
): void {
  const triggerRef = useRef(onTrigger);
  useEffect(() => {
    triggerRef.current = onTrigger;
  });
  useEffect(() => {
    const code = `Key${key.toUpperCase()}`;
    const handle = (event: globalThis.KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey)
        return;
      if (event.key.toLowerCase() !== key && event.code !== code) return;
      event.preventDefault();
      if (!event.repeat) triggerRef.current();
    };
    window.addEventListener("keydown", handle, true);
    return () => {
      window.removeEventListener("keydown", handle, true);
    };
  }, [key]);
}
