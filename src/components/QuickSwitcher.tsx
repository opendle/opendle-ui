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
import { IconButton } from "./IconButton.js";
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
  /**
   * Shown in place of the items when the section is empty and another
   * section has items. Without it, an empty section is hidden.
   */
  readonly emptyLabel?: string;
}

export interface QuickSwitcherProps {
  readonly open: boolean;
  /** The accessible name of the dialog and of the search input. */
  readonly label: string;
  /** The placeholder. The default is the label. */
  readonly placeholder?: string;
  readonly query: string;
  readonly onQueryChange: (query: string) => void;
  /**
   * Enter in the input, or a pause of `searchDelay` after a change. The
   * focus stays in the input.
   */
  readonly onSearch: (query: string) => void;
  /**
   * Milliseconds without a change in the input before `onSearch`. Without
   * it, only Enter starts the search.
   */
  readonly searchDelay?: number;
  /**
   * `list` (the default) puts the sections one below the other. `columns`
   * puts them side by side; Left and Right move between the columns. A
   * narrow screen stacks the columns.
   */
  readonly layout?: "list" | "columns";
  readonly sections: readonly QuickSwitcherSection[];
  readonly loading?: boolean;
  readonly loadingLabel?: string;
  /** The close button. It shows only on a narrow screen, without Escape. */
  readonly closeLabel?: string;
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
const SECTION_SELECTOR = ".od-quick-switcher-section";

/** The result links in each column, or in one list when columns stack. */
function optionGroups(
  results: HTMLElement | null,
  columns: boolean,
): HTMLElement[][] {
  if (results === null) return [];
  const groups = Array.from(
    results.querySelectorAll<HTMLElement>(SECTION_SELECTOR),
    (section) =>
      Array.from(section.querySelectorAll<HTMLElement>(OPTION_SELECTOR)),
  ).filter((group) => group.length > 0);
  const lefts = new Set(
    groups.map((group) =>
      Math.round(group[0]?.getBoundingClientRect().left ?? 0),
    ),
  );
  return columns && lefts.size > 1 ? groups : [groups.flat()];
}

const SIDE_STEPS: Readonly<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
};

/** The next focus target for an arrow key, or null to keep the default. */
function arrowTarget(
  key: string,
  target: EventTarget,
  input: HTMLElement,
  groups: readonly HTMLElement[][],
): HTMLElement | null {
  const first = groups[0] ?? [];
  if (target === input) {
    if (key === "ArrowDown") return first[0] ?? null;
    return key === "ArrowUp" ? (first.at(-1) ?? null) : null;
  }
  const column = groups.findIndex((group) =>
    group.includes(target as HTMLElement),
  );
  const options = groups[column] ?? [];
  const row = options.indexOf(target as HTMLElement);
  // Up and Down go back to the input past the first or the last result.
  if (key === "ArrowDown") return options[row + 1] ?? input;
  if (key === "ArrowUp") return options[row - 1] ?? input;
  const side = groups[column + (SIDE_STEPS[key] ?? Number.NaN)];
  return side?.[Math.min(row, side.length - 1)] ?? null;
}

/**
 * Call `onSearch` now, or after `delay` without a change. The delayed call
 * does not repeat the last search. The dialog close cancels a pending call.
 */
function useDelayedSearch(
  open: boolean,
  onSearch: (query: string) => void,
  delay: number | undefined,
) {
  // A stable holder: the effect cleanup clears the latest pending search.
  const timerRef = useRef<{ id?: ReturnType<typeof setTimeout> }>({});
  const searchedRef = useRef<string | null>(null);
  const onSearchRef = useRef(onSearch);
  useEffect(() => {
    onSearchRef.current = onSearch;
  });
  useEffect(() => {
    searchedRef.current = null;
    const timer = timerRef.current;
    return () => {
      clearTimeout(timer.id);
    };
  }, [open]);

  const search = (value: string) => {
    clearTimeout(timerRef.current.id);
    searchedRef.current = value.trim();
    onSearchRef.current(value);
  };
  const schedule = (value: string) => {
    clearTimeout(timerRef.current.id);
    // The host shows its default content for an empty input.
    if (value.trim() === "") searchedRef.current = "";
    if (delay === undefined) return;
    timerRef.current.id = setTimeout(() => {
      if (value.trim() !== searchedRef.current) search(value);
    }, delay);
  };
  return { search, schedule };
}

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

function QuickSwitcherOption({
  item,
  onSelect,
}: {
  readonly item: QuickSwitcherItem;
  readonly onSelect: QuickSwitcherProps["onSelect"];
}) {
  return (
    <a
      className="od-quick-switcher-option"
      data-quick-switcher-option=""
      href={item.href}
      onClick={(event) => {
        onSelect(item, event);
      }}
    >
      <QuickSwitcherPicture imageUrl={item.imageUrl} label={item.label} />
      <span className="od-quick-switcher-text">
        <span className="od-quick-switcher-label">{item.label}</span>
        {item.description ? (
          <span className="od-quick-switcher-description">
            {item.description}
          </span>
        ) : null}
      </span>
      {item.meta ? (
        <span className="od-quick-switcher-meta">{item.meta}</span>
      ) : null}
    </a>
  );
}

function QuickSwitcherSectionView({
  headingId,
  onSelect,
  section,
}: {
  readonly headingId: string;
  readonly onSelect: QuickSwitcherProps["onSelect"];
  readonly section: QuickSwitcherSection;
}) {
  return (
    <section aria-labelledby={headingId} className="od-quick-switcher-section">
      <h3 id={headingId}>{section.label}</h3>
      {section.items.length === 0 ? (
        <p className="od-quick-switcher-section-empty">{section.emptyLabel}</p>
      ) : (
        <ul>
          {section.items.map((item) => (
            <li key={item.id}>
              <QuickSwitcherOption item={item} onSelect={onSelect} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function isTypingKey(event: KeyboardEvent<HTMLElement>): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  return event.key.length === 1 || event.key === "Backspace";
}

/**
 * A centred search dialog that jumps to a record. The input has the focus
 * when it opens. Up and Down move between the input and the results in a
 * loop, Left and Right move between columns, Enter in the input starts the
 * search, Enter on a result opens it, and Escape closes the dialog. The host
 * owns the data and the search.
 */
export function QuickSwitcher({
  closeLabel = "Close search",
  empty,
  label,
  layout = "list",
  loading = false,
  loadingLabel = "Searching",
  onClose,
  onQueryChange,
  onSearch,
  onSelect,
  open,
  placeholder,
  query,
  searchDelay,
  sections,
}: QuickSwitcherProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const { search, schedule } = useDelayedSearch(open, onSearch, searchDelay);
  const headingId = useId();
  const hasItems = sections.some((section) => section.items.length > 0);
  const visible = hasItems
    ? sections.filter(
        (section) =>
          section.items.length > 0 || section.emptyLabel !== undefined,
      )
    : [];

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
        search(query);
        return;
      }
    } else if (isTypingKey(event)) {
      // Typing on a result goes back to the input and types there.
      input?.focus({ preventScroll: true });
      return;
    }
    if (!event.key.startsWith("Arrow") || input === null) return;
    const groups = optionGroups(resultsRef.current, layout === "columns");
    const next = arrowTarget(event.key, event.target, input, groups);
    if (next === null) return;
    event.preventDefault();
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: "nearest" });
  };

  return (
    <Dialog
      appearance="bare"
      className="od-quick-switcher"
      data-layout={layout}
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
              const { value } = event.currentTarget;
              onQueryChange(value);
              schedule(value);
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
          <IconButton
            className="od-quick-switcher-close"
            icon={<Icon name="close" />}
            label={closeLabel}
            onClick={onClose}
          />
        </div>
        {visible.length === 0 && (loading || empty === undefined) ? null : (
          <div
            aria-busy={loading}
            className="od-quick-switcher-results"
            data-layout={layout}
            ref={resultsRef}
          >
            {visible.length === 0
              ? empty
              : visible.map((section) => (
                  <QuickSwitcherSectionView
                    headingId={`${headingId}-${section.id}`}
                    key={section.id}
                    onSelect={onSelect}
                    section={section}
                  />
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
