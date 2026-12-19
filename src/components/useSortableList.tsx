import {
  useEffect,
  useId,
  useLayoutEffect,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
} from "react";

import {
  movedOrder,
  sortableShift,
  sortableTarget,
  type SortableRect,
} from "./sortableList.js";
import { useMediaQuery } from "./useMediaQuery.js";

export interface SortableMove {
  readonly id: string;
  readonly from: number;
  readonly to: number;
}

export interface UseSortableListOptions {
  /** The current order. */
  readonly ids: readonly string[];
  /** Receives the complete new order. */
  readonly onReorder: (ids: string[], move: SortableMove) => void;
  /** The name of an item, for the announcements. */
  readonly label: (id: string) => string;
  readonly disabled?: boolean;
  /** The keys that move an item on its handle. The default is `arrows`. */
  readonly keys?: "arrows" | "alt-arrows";
}

export interface SortableItemProps {
  ref: (element: HTMLElement | null) => void;
  style: CSSProperties | undefined;
  "data-sort": "dragging" | "shifting" | undefined;
}

export interface SortableHandleProps {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  onPointerUp: (event: PointerEvent<HTMLElement>) => void;
  onPointerCancel: (event: PointerEvent<HTMLElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  onClickCapture: (event: MouseEvent<HTMLElement>) => void;
  "aria-describedby": string;
  "aria-keyshortcuts": string;
}

export interface SortableList {
  /** Spread on each item element. */
  item(id: string): SortableItemProps;
  /** Spread on the element that starts a drag: a handle button, or a whole row button. */
  handle(id: string): SortableHandleProps;
  readonly activeId: string | null;
  /** Hidden instructions (target of aria-describedby) and the polite live region. Render once next to the list. */
  readonly status: ReactElement;
}

/** The mouse moves this far before a drag starts. */
const MOUSE_SLOP = 4;
/** A touch or pen press that moves farther than this is a scroll. */
const PRESS_SLOP = 8;
/** A touch or pen press starts a drag after this time. */
const PRESS_MS = 250;
/** The pointer scrolls the container in this band at its top and bottom. */
const SCROLL_EDGE = 48;
/** The scroll speed at the edge, in pixels for each frame. */
const SCROLL_SPEED = 18;
const SLIDE = "transform 150ms ease";
/** A click that follows a drop in this time is part of the drag. */
const CLICK_AFTER_DROP_MS = 400;

interface DragView {
  readonly id: string;
  readonly key: string;
  readonly from: number;
  readonly to: number;
  readonly offset: number;
  readonly shift: number;
}

interface Session {
  readonly id: string;
  readonly from: number;
  readonly key: string;
  readonly ids: readonly string[];
  readonly pointerId: number;
  readonly handle: HTMLElement;
  /** Mouse, and a touch handle that pans nothing, start after a small move. */
  readonly onMove: boolean;
  readonly touch: boolean;
  readonly startX: number;
  readonly startY: number;
  readonly detach: (() => void)[];
  x: number;
  y: number;
  active: boolean;
  timer: number | undefined;
  frame: number | undefined;
  rects: SortableRect[];
  anchor: HTMLElement | null;
  anchorTop: number;
  scroller: HTMLElement | null;
  shift: number;
  to: number;
}

interface Settings {
  readonly ids: readonly string[];
  readonly key: string;
  readonly onReorder: (ids: string[], move: SortableMove) => void;
  readonly label: (id: string) => string;
  readonly disabled: boolean;
  readonly keys: "arrows" | "alt-arrows";
  readonly instructionsId: string;
}

function idsKey(ids: readonly string[]): string {
  return ids.join("\u0000");
}

/** The style and state of one item: dragged, sliding, or at rest. */
function itemState(
  active: DragView | null,
  id: string,
  index: number,
  reducedMotion: boolean,
): Omit<SortableItemProps, "ref"> {
  if (active === null) return { style: undefined, "data-sort": undefined };
  if (id === active.id)
    return {
      style: {
        position: "relative",
        zIndex: 2,
        transform: `translate3d(0, ${String(active.offset)}px, 0)`,
        transition: "none",
      },
      "data-sort": "dragging",
    };
  const { from, to } = active;
  const shift =
    from < to && index > from && index <= to
      ? -active.shift
      : to < from && index >= to && index < from
        ? active.shift
        : 0;
  const transition = reducedMotion ? "none" : SLIDE;
  return shift === 0
    ? { style: { transition }, "data-sort": undefined }
    : {
        style: {
          transform: `translate3d(0, ${String(shift)}px, 0)`,
          transition,
        },
        "data-sort": "shifting",
      };
}

/** The move of a key on a handle: -1 up, 1 down, or 0 for another key. */
function keyStep(
  event: KeyboardEvent<HTMLElement>,
  keys: "arrows" | "alt-arrows",
): number {
  if (
    event.altKey !== (keys === "alt-arrows") ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  )
    return 0;
  return event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
}

function scrollParent(element: HTMLElement): HTMLElement | null {
  for (
    let node = element.parentElement;
    node !== null &&
    node !== document.body &&
    node !== document.documentElement;
    node = node.parentElement
  ) {
    if (
      /auto|scroll|overlay/.test(getComputedStyle(node).overflowY) &&
      node.scrollHeight > node.clientHeight
    )
      return node;
  }
  return null;
}

function listen<K extends keyof HTMLElementEventMap>(
  session: Session,
  target: HTMLElement | Document,
  type: K,
  listener: (event: HTMLElementEventMap[K]) => void,
  options: AddEventListenerOptions,
) {
  target.addEventListener(type, listener as EventListener, options);
  session.detach.push(() => {
    target.removeEventListener(type, listener as EventListener, options);
  });
}

/** The drag state that changes without a render: the pointer and the DOM. */
class SortableController {
  private readonly elements = new Map<string, HTMLElement>();
  private readonly refs = new Map<
    string,
    (element: HTMLElement | null) => void
  >();
  private session: Session | null = null;
  private suppressClick = false;
  private suppressTimer: number | undefined;
  private pendingFocus: string | null = null;
  private settings: Settings | null = null;

  constructor(
    private readonly setView: (view: DragView | null) => void,
    private readonly setAnnouncement: (text: string) => void,
  ) {}

  sync(settings: Settings) {
    this.settings = settings;
    // Keep one stable ref callback for each mounted item.
    for (const id of this.refs.keys())
      if (!this.elements.has(id)) this.refs.delete(id);
  }

  ref(id: string) {
    let ref = this.refs.get(id);
    if (ref === undefined) {
      ref = (element) => {
        if (element !== null) this.elements.set(id, element);
        else this.elements.delete(id);
      };
      this.refs.set(id, ref);
    }
    return ref;
  }

  /** Ends a drag whose list changed, became disabled, or unmounted. */
  cancel() {
    this.end(false);
  }

  pointerDown(id: string, event: PointerEvent<HTMLElement>) {
    const settings = this.settings;
    if (
      settings === null ||
      settings.disabled ||
      this.session !== null ||
      !event.isPrimary ||
      (event.pointerType === "mouse" && event.button !== 0)
    )
      return;
    const from = settings.ids.indexOf(id);
    if (from < 0 || !this.elements.has(id)) return;
    this.clearSuppress();
    const handle = event.currentTarget;
    const touch = event.pointerType !== "mouse";
    const session: Session = {
      id,
      from,
      key: settings.key,
      ids: settings.ids,
      pointerId: event.pointerId,
      handle,
      onMove: !touch || getComputedStyle(handle).touchAction === "none",
      touch,
      startX: event.clientX,
      startY: event.clientY,
      detach: [],
      x: event.clientX,
      y: event.clientY,
      active: false,
      timer: undefined,
      frame: undefined,
      rects: [],
      anchor: null,
      anchorTop: 0,
      scroller: null,
      shift: 0,
      to: from,
    };
    this.session = session;
    try {
      handle.setPointerCapture(event.pointerId);
    } catch {
      // A pointer that is no longer active cannot be captured.
    }
    this.watch(session);
  }

  /** Listens to the page for the length of one press. */
  private watch(session: Session) {
    listen(
      session,
      session.handle,
      "lostpointercapture",
      () => {
        if (this.session === session) this.end(false);
      },
      {},
    );
    listen(
      session,
      document,
      "keydown",
      (keyEvent) => {
        if (keyEvent.key !== "Escape") return;
        if (session.active) {
          keyEvent.preventDefault();
          keyEvent.stopPropagation();
        }
        this.end(false);
      },
      { capture: true },
    );
    listen(
      session,
      document,
      "selectstart",
      (selectEvent) => {
        selectEvent.preventDefault();
      },
      { capture: true },
    );
    listen(
      session,
      document,
      "scroll",
      () => {
        if (session.active) this.update();
      },
      { capture: true, passive: true },
    );
    if (session.touch) {
      // Only a non-passive listener can stop the page scroll of an active drag.
      // react-doctor-disable-next-line client-passive-event-listeners, react-doctor/client-passive-event-listeners
      listen(
        session,
        session.handle,
        "touchmove",
        (touchEvent) => {
          if (session.active && touchEvent.cancelable)
            touchEvent.preventDefault();
        },
        { passive: false },
      );
      listen(
        session,
        session.handle,
        "contextmenu",
        (menuEvent) => {
          menuEvent.preventDefault();
        },
        {},
      );
      if (!session.onMove)
        session.timer = window.setTimeout(() => {
          this.activate();
        }, PRESS_MS);
    }
  }

  pointerMove(event: PointerEvent<HTMLElement>) {
    const session = this.session;
    if (session?.pointerId !== event.pointerId) return;
    session.x = event.clientX;
    session.y = event.clientY;
    if (!session.active) {
      const distance = Math.hypot(
        session.x - session.startX,
        session.y - session.startY,
      );
      if (session.onMove) {
        if (distance >= MOUSE_SLOP) this.activate();
      } else if (distance > PRESS_SLOP) this.end(false);
      return;
    }
    this.update();
    this.scroll();
  }

  pointerUp(event: PointerEvent<HTMLElement>) {
    if (this.session?.pointerId === event.pointerId) this.end(true);
    else if (this.suppressClick) this.expireSuppress();
  }

  pointerCancel(event: PointerEvent<HTMLElement>) {
    if (this.session?.pointerId === event.pointerId) this.end(false);
    if (this.suppressClick) this.expireSuppress();
  }

  clickCapture(event: MouseEvent<HTMLElement>) {
    if (!this.suppressClick) return;
    this.clearSuppress();
    event.preventDefault();
    event.stopPropagation();
  }

  keyDown(id: string, event: KeyboardEvent<HTMLElement>) {
    const settings = this.settings;
    if (settings === null || this.session?.active === true) return;
    this.clearSuppress();
    const step = keyStep(event, settings.keys);
    if (step === 0 || settings.disabled) return;
    event.preventDefault();
    const from = settings.ids.indexOf(id);
    const to = from + step;
    if (from < 0 || to < 0 || to >= settings.ids.length) return;
    this.pendingFocus = id;
    this.commit(settings.ids, id, from, to);
  }

  /** Moves the focus to the handle of an item that a key moved. */
  restoreFocus() {
    const id = this.pendingFocus;
    const settings = this.settings;
    if (id === null || settings === null) return;
    this.pendingFocus = null;
    const element = this.elements.get(id);
    if (element === undefined) return;
    const described = (node: Element) =>
      node
        .getAttribute("aria-describedby")
        ?.split(/\s+/)
        .includes(settings.instructionsId) === true;
    const handle = described(element)
      ? element
      : [...element.querySelectorAll("[aria-describedby]")].find(described);
    if (handle instanceof HTMLElement && handle !== document.activeElement)
      handle.focus();
  }

  private activate() {
    const session = this.session;
    if (session === null || session.active) return;
    window.clearTimeout(session.timer);
    const rects: SortableRect[] = [];
    for (const id of session.ids) {
      const bounds = this.elements.get(id)?.getBoundingClientRect();
      if (bounds === undefined) {
        this.end(false);
        return;
      }
      rects.push({ top: bounds.top, bottom: bounds.bottom });
    }
    const element = this.elements.get(session.id);
    if (element === undefined) return;
    session.active = true;
    session.rects = rects;
    session.shift = sortableShift(rects, session.from);
    session.anchor = element.parentElement;
    session.anchorTop = session.anchor?.getBoundingClientRect().top ?? 0;
    session.scroller = scrollParent(element);
    window.getSelection()?.removeAllRanges();
    this.update();
    this.scroll();
  }

  private update() {
    const session = this.session;
    if (!session?.active) return;
    const first = session.rects[0];
    const last = session.rects.at(-1);
    const source = session.rects[session.from];
    if (first === undefined || last === undefined || source === undefined)
      return;
    const moved =
      (session.anchor?.getBoundingClientRect().top ?? session.anchorTop) -
      session.anchorTop;
    const offset = Math.round(
      Math.min(
        Math.max(session.y - session.startY - moved, first.top - source.top),
        last.bottom - source.bottom,
      ),
    );
    session.to = sortableTarget(session.rects, session.from, offset);
    this.setView({
      id: session.id,
      key: session.key,
      from: session.from,
      to: session.to,
      offset,
      shift: session.shift,
    });
  }

  private speed() {
    const session = this.session;
    if (!session?.active) return 0;
    const bounds = session.scroller?.getBoundingClientRect();
    const top = Math.max(bounds?.top ?? 0, 0);
    const bottom = Math.min(
      bounds?.bottom ?? window.innerHeight,
      window.innerHeight,
    );
    const depth =
      session.y < top + SCROLL_EDGE
        ? -(top + SCROLL_EDGE - session.y)
        : session.y > bottom - SCROLL_EDGE
          ? session.y - (bottom - SCROLL_EDGE)
          : 0;
    if (depth === 0) return 0;
    const ratio = Math.min(Math.abs(depth) / SCROLL_EDGE, 1);
    return Math.sign(depth) * Math.ceil(SCROLL_SPEED * ratio * ratio);
  }

  /** Scrolls the nearest scroll container while the pointer is near its edge. */
  private scroll() {
    const session = this.session;
    if (session === null || session.frame !== undefined || this.speed() === 0)
      return;
    const step = () => {
      session.frame = undefined;
      if (this.session !== session) return;
      const speed = this.speed();
      if (speed === 0) return;
      const scroller = session.scroller ?? document.scrollingElement;
      if (scroller === null) return;
      const before = scroller.scrollTop;
      scroller.scrollTop = before + speed;
      if (scroller.scrollTop === before) return;
      this.update();
      session.frame = window.requestAnimationFrame(step);
    };
    session.frame = window.requestAnimationFrame(step);
  }

  private end(drop: boolean) {
    const session = this.session;
    if (session === null) return;
    this.session = null;
    window.clearTimeout(session.timer);
    if (session.frame !== undefined) window.cancelAnimationFrame(session.frame);
    for (const detach of session.detach) detach();
    // A cancelled drag keeps the capture, so the release and its click come
    // back to the handle, which ignores them.
    const held = session.active && !drop;
    if (!held && session.handle.hasPointerCapture(session.pointerId))
      session.handle.releasePointerCapture(session.pointerId);
    if (!session.active) return;
    this.suppressClick = true;
    window.clearTimeout(this.suppressTimer);
    if (drop) this.expireSuppress();
    this.setView(null);
    if (drop && session.to !== session.from)
      this.commit(session.ids, session.id, session.from, session.to);
  }

  private commit(ids: readonly string[], id: string, from: number, to: number) {
    const settings = this.settings;
    if (settings === null) return;
    const order = movedOrder(ids, from, to);
    this.setAnnouncement(
      `${settings.label(id)} moved to position ${String(to + 1)} of ${String(order.length)}.`,
    );
    settings.onReorder(order, { id, from, to });
  }

  private expireSuppress() {
    window.clearTimeout(this.suppressTimer);
    this.suppressTimer = window.setTimeout(() => {
      this.suppressClick = false;
    }, CLICK_AFTER_DROP_MS);
  }

  private clearSuppress() {
    this.suppressClick = false;
    window.clearTimeout(this.suppressTimer);
  }
}

/**
 * Drag and keyboard reordering of a vertical list. The dragged item follows
 * the pointer and the items between its source and its slot slide out of the
 * way. A drop or an arrow key on a handle calls `onReorder` one time with the
 * complete new order; the host updates the list in the same event.
 */
export function useSortableList({
  ids,
  onReorder,
  label,
  disabled = false,
  keys = "arrows",
}: UseSortableListOptions): SortableList {
  const instructionsId = useId();
  const [view, setView] = useState<DragView | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [controller] = useState(
    () => new SortableController(setView, setAnnouncement),
  );
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const key = idsKey(ids);

  useLayoutEffect(() => {
    controller.sync({
      ids,
      key,
      onReorder,
      label,
      disabled,
      keys,
      instructionsId,
    });
  });
  useLayoutEffect(() => {
    controller.restoreFocus();
  }, [controller, key]);
  useEffect(
    () => () => {
      controller.cancel();
    },
    [controller, disabled, key],
  );

  const active = view !== null && !disabled && view.key === key ? view : null;
  const positions =
    active === null ? null : new Map(ids.map((id, index) => [id, index]));
  const shortcuts =
    keys === "alt-arrows" ? "Alt+ArrowUp Alt+ArrowDown" : "ArrowUp ArrowDown";
  const instructions =
    keys === "alt-arrows"
      ? "Press Alt with the up or down arrow key to move the item."
      : "Press the up or down arrow key to move the item.";

  return {
    item(id) {
      return {
        ref: controller.ref(id),
        ...itemState(active, id, positions?.get(id) ?? -1, reducedMotion),
      };
    },
    handle(id) {
      return {
        onPointerDown: (event) => {
          controller.pointerDown(id, event);
        },
        onPointerMove: (event) => {
          controller.pointerMove(event);
        },
        onPointerUp: (event) => {
          controller.pointerUp(event);
        },
        onPointerCancel: (event) => {
          controller.pointerCancel(event);
        },
        onKeyDown: (event) => {
          controller.keyDown(id, event);
        },
        onClickCapture: (event) => {
          controller.clickCapture(event);
        },
        "aria-describedby": instructionsId,
        "aria-keyshortcuts": shortcuts,
      };
    },
    activeId: active?.id ?? null,
    status: (
      <>
        <span className="od-visually-hidden" id={instructionsId}>
          {instructions}
        </span>
        <span
          aria-live="polite"
          aria-atomic="true"
          className="od-visually-hidden"
        >
          {announcement}
        </span>
      </>
    ),
  };
}
