import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { createPortal } from "react-dom";

import { classes } from "./classes.js";
import { Icon } from "./Icon.js";

export type ToastTone = "neutral" | "success" | "error";

export interface ToastProps extends HTMLAttributes<HTMLOutputElement> {
  readonly children: ReactNode;
  readonly onDismiss?: () => void;
  /** `success` and `error` add an icon. */
  readonly tone?: ToastTone;
}

type ModalSubscriber = () => void;

const modalSubscribers = new Set<ModalSubscriber>();
let activeModalDialog: HTMLDialogElement | null = null;
let modalObserver: MutationObserver | null = null;

function findActiveModalDialog(): HTMLDialogElement | null {
  if (typeof document === "undefined") return null;
  try {
    const focusedDialog =
      document.activeElement instanceof Element
        ? document.activeElement.closest("dialog:modal")
        : null;
    if (focusedDialog instanceof HTMLDialogElement) return focusedDialog;

    const hitTarget = document.elementFromPoint(
      Math.max(0, Math.floor(window.innerWidth / 2)),
      Math.max(0, Math.floor(window.innerHeight / 2)),
    );
    const hitDialog = hitTarget?.closest("dialog:modal");
    if (hitDialog instanceof HTMLDialogElement) return hitDialog;

    const modalDialogs =
      document.querySelectorAll<HTMLDialogElement>("dialog:modal");
    return modalDialogs.item(modalDialogs.length - 1);
  } catch {
    return null;
  }
}

function updateActiveModalDialog() {
  const nextDialog = findActiveModalDialog();
  if (nextDialog === activeModalDialog) return;
  activeModalDialog = nextDialog;
  for (const subscriber of modalSubscribers) subscriber();
}

function nodeContainsDialog(node: Node) {
  return (
    node instanceof HTMLDialogElement ||
    (node instanceof Element && node.querySelector("dialog") !== null)
  );
}

function modalMutationCanChangeTarget(record: MutationRecord) {
  if (record.type === "attributes")
    return record.target instanceof HTMLDialogElement;
  return [...record.addedNodes, ...record.removedNodes].some(
    nodeContainsDialog,
  );
}

function startModalTracking() {
  if (modalObserver !== null || typeof document === "undefined") return;
  document.addEventListener("focusin", updateActiveModalDialog);
  document.addEventListener("toggle", updateActiveModalDialog, true);
  document.addEventListener("close", updateActiveModalDialog, true);
  modalObserver = new MutationObserver((records) => {
    if (records.some(modalMutationCanChangeTarget)) updateActiveModalDialog();
  });
  modalObserver.observe(document.documentElement, {
    attributeFilter: ["open"],
    attributes: true,
    childList: true,
    subtree: true,
  });
  updateActiveModalDialog();
}

function stopModalTracking() {
  if (modalObserver === null || modalSubscribers.size !== 0) return;
  document.removeEventListener("focusin", updateActiveModalDialog);
  document.removeEventListener("toggle", updateActiveModalDialog, true);
  document.removeEventListener("close", updateActiveModalDialog, true);
  modalObserver.disconnect();
  modalObserver = null;
  activeModalDialog = null;
}

function subscribeToActiveModal(subscriber: ModalSubscriber) {
  modalSubscribers.add(subscriber);
  startModalTracking();
  return () => {
    modalSubscribers.delete(subscriber);
    stopModalTracking();
  };
}

function useActiveModalDialog() {
  return useSyncExternalStore(
    subscribeToActiveModal,
    () => activeModalDialog,
    () => null,
  );
}

function subscribeToHydration() {
  return () => undefined;
}

function useHasHydrated() {
  return useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
}

function createToastPortalContainer() {
  if (typeof document === "undefined") return null;
  const container = document.createElement("span");
  container.dataset.odToastPortalHost = "";
  return container;
}

interface ToastLayerProps {
  /** One element with the `popover` attribute. */
  readonly children: ReactNode;
}

/**
 * Show the popover of the toasts in the top layer, inside the active modal
 * dialog when there is one, so the toasts show above the dialog and outside
 * its clip.
 */
function ToastLayer({ children }: ToastLayerProps) {
  const activeDialog = useActiveModalDialog();
  const hasHydrated = useHasHydrated();
  const inlineHostRef = useRef<HTMLSpanElement>(null);
  const [portalContainer] = useState(createToastPortalContainer);

  useLayoutEffect(() => {
    if (!hasHydrated) return;
    // The dialog can leave the page in this commit, before the tracking
    // sees it go.
    const dialog =
      activeDialog?.isConnected === true && activeDialog.matches(":modal")
        ? activeDialog
        : null;
    const target = dialog ?? inlineHostRef.current;
    if (portalContainer === null || target === null) return;
    target.append(portalContainer);
    // A move in the document closes a popover, so show it again.
    const popover = portalContainer.firstElementChild;
    if (
      popover instanceof HTMLElement &&
      popover.isConnected &&
      typeof popover.showPopover === "function" &&
      !popover.matches(":popover-open")
    ) {
      popover.showPopover();
    }
  }, [activeDialog, hasHydrated, portalContainer]);

  useLayoutEffect(
    () => () => {
      portalContainer?.remove();
    },
    [portalContainer],
  );

  if (!hasHydrated || portalContainer === null) return children;
  return (
    <>
      <span data-od-toast-inline-host="" ref={inlineHostRef} />
      {createPortal(children, portalContainer)}
    </>
  );
}

interface ToastContentProps {
  readonly children: ReactNode;
  readonly tone: ToastTone;
  readonly onDismiss: (() => void) | undefined;
  readonly dismissLabel: string;
  /** A card: the children fill it and the close button is an icon. */
  readonly card?: boolean;
}

function ToastContent({
  card = false,
  children,
  dismissLabel,
  onDismiss,
  tone,
}: ToastContentProps) {
  return (
    <>
      {tone === "neutral" ? null : (
        <Icon name={tone === "error" ? "alert" : "check"} size={16} />
      )}
      {card ? (
        <div className="od-toast-content">{children}</div>
      ) : (
        <span>{children}</span>
      )}
      {onDismiss ? (
        <button
          type="button"
          aria-label={dismissLabel}
          onClick={onDismiss}
          title={card ? dismissLabel : undefined}
        >
          {card ? <Icon name="close" size={16} /> : "×"}
        </button>
      ) : null}
    </>
  );
}

/** One message above all content, also above an open dialog. */
export function Toast({
  children,
  className,
  onDismiss,
  tone = "neutral",
  ...props
}: ToastProps) {
  const hasHydrated = useHasHydrated();
  return (
    <ToastLayer>
      <output
        {...props}
        className={classes("od-toast", className)}
        data-tone={tone}
        popover={hasHydrated ? "manual" : undefined}
      >
        <ToastContent
          dismissLabel="Dismiss message"
          onDismiss={onDismiss}
          tone={tone}
        >
          {children}
        </ToastContent>
      </output>
    </ToastLayer>
  );
}

export interface ToastOptions {
  /**
   * A card in place of the text, for example a link to a new alert. The
   * message then only identifies the toast for the same-message rule.
   */
  readonly content?: ReactNode;
  /** Give the toast a close button with this name. An error always has one. */
  readonly dismissLabel?: string;
}

export interface ToastMessage extends ToastOptions {
  readonly id: number;
  readonly message: string;
  readonly tone: ToastTone;
  /** The toast closes: it stays for the time of its leave animation. */
  readonly leaving?: boolean;
}

export interface ToastStackProps {
  /** The toasts, the oldest first. The newest is nearest the screen edge. */
  readonly toasts: readonly ToastMessage[];
  /**
   * The close button of a toast. An error has one, and each toast with a
   * `dismissLabel`. The time of a toast does not call it.
   */
  readonly onDismiss: (id: number) => void;
  /** Stop (`true`) or continue the time of the toasts. */
  readonly onPause?: (paused: boolean) => void;
  /** The accessible name of the close button. */
  readonly dismissLabel?: string;
  /**
   * `center` (default) puts the stack at the bottom center. `end` puts it
   * at the bottom end corner, and at the top on a narrow screen.
   */
  readonly placement?: "center" | "end";
  readonly className?: string;
}

/**
 * The toasts of a `useToastQueue`, one above the other. A pointer or the
 * focus on the stack stops the time of all its toasts.
 */
export function ToastStack({
  className,
  dismissLabel = "Dismiss message",
  onDismiss,
  onPause,
  placement = "center",
  toasts,
}: ToastStackProps) {
  const hasHydrated = useHasHydrated();
  if (toasts.length === 0) return null;
  return (
    <ToastLayer>
      {/* react-doctor-disable-next-line react-doctor/no-noninteractive-element-interactions, react-doctor/no-static-element-interactions -- A pointer or the focus on the stack only stops the time of the toasts. */}
      <div
        className={classes("od-toast-stack", className)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            onPause?.(false);
        }}
        onFocus={() => onPause?.(true)}
        onPointerEnter={() => onPause?.(true)}
        onPointerLeave={() => onPause?.(false)}
        data-placement={placement === "end" ? placement : undefined}
        popover={hasHydrated ? "manual" : undefined}
      >
        {toasts.map((toast) => (
          <div
            className="od-toast-slot"
            data-leaving={toast.leaving === true || undefined}
            key={toast.id}
          >
            <output
              className="od-toast"
              data-layout={toast.content === undefined ? undefined : "card"}
              data-tone={toast.tone}
            >
              <ToastContent
                card={toast.content !== undefined}
                dismissLabel={toast.dismissLabel ?? dismissLabel}
                onDismiss={
                  toast.tone === "error" || toast.dismissLabel !== undefined
                    ? () => {
                        onDismiss(toast.id);
                      }
                    : undefined
                }
                tone={toast.tone}
              >
                {toast.content ?? toast.message}
              </ToastContent>
            </output>
          </div>
        ))}
      </div>
    </ToastLayer>
  );
}

export interface ToastQueue {
  /** The toasts, the oldest first. Render them with `ToastStack`. */
  readonly toasts: readonly ToastMessage[];
  /** Show a toast and give its ID. */
  readonly showToast: (
    message: string,
    tone?: ToastTone,
    options?: ToastOptions,
  ) => number;
  readonly dismissToast: (id: number) => void;
  /** Stop (`true`) or continue the time of all toasts. */
  readonly pauseToasts: (paused: boolean) => void;
}

interface ToastTimer {
  /** The time that the toast has left, in milliseconds. */
  readonly left: number;
  readonly start: number;
  readonly handle: ReturnType<typeof setTimeout> | null;
}

/** The time of the leave animation, in milliseconds. */
const leaveTime = 200;

/**
 * Several toasts at a time, each with its own time: a message shows for
 * `duration` milliseconds and an error for `errorDuration`. When a toast
 * comes and `limit` toasts show, the oldest message closes, or the oldest
 * error when all are errors. The same message with the same tone does not
 * show two times: its time starts again. Render the toasts with
 * `<ToastStack toasts={toasts} onDismiss={dismissToast} onPause={pauseToasts}/>`.
 */
export function useToastQueue(
  duration = 4000,
  errorDuration = duration * 2,
  limit = 3,
): ToastQueue {
  const [toasts, setToasts] = useState<readonly ToastMessage[]>([]);
  const list = useRef<readonly ToastMessage[]>([]);
  const timers = useRef(new Map<number, ToastTimer>());
  const leaves = useRef(new Set<ReturnType<typeof setTimeout>>());
  const paused = useRef(false);
  const nextId = useRef(1);

  const commit = useCallback((next: readonly ToastMessage[]) => {
    list.current = next;
    setToasts(next);
  }, []);

  const dismissToast = useCallback(
    (id: number) => {
      const timer = timers.current.get(id);
      if (timer?.handle) clearTimeout(timer.handle);
      timers.current.delete(id);
      if (!list.current.some((toast) => toast.id === id && !toast.leaving))
        return;
      commit(
        list.current.map((toast) =>
          toast.id === id ? { ...toast, leaving: true } : toast,
        ),
      );
      const leave = setTimeout(() => {
        leaves.current.delete(leave);
        const next = list.current.filter((toast) => toast.id !== id);
        // An empty stack leaves the page without a pointer or focus event:
        // the next toast must not start paused.
        if (next.length === 0) paused.current = false;
        commit(next);
      }, leaveTime);
      leaves.current.add(leave);
    },
    [commit],
  );

  const run = useCallback(
    (id: number, left: number) => {
      const old = timers.current.get(id);
      if (old?.handle) clearTimeout(old.handle);
      timers.current.set(id, {
        left,
        start: Date.now(),
        handle: paused.current
          ? null
          : setTimeout(() => {
              dismissToast(id);
            }, left),
      });
    },
    [dismissToast],
  );

  const showToast = useCallback(
    (
      message: string,
      tone: ToastTone = "success",
      options: ToastOptions = {},
    ) => {
      const time = tone === "error" ? errorDuration : duration;
      const shown = list.current.filter((toast) => !toast.leaving);
      const same = shown.find(
        (toast) => toast.message === message && toast.tone === tone,
      );
      if (same !== undefined) {
        run(same.id, time);
        return same.id;
      }
      if (shown.length >= limit) {
        const oldest =
          shown.find((toast) => toast.tone !== "error") ?? shown[0];
        if (oldest !== undefined) dismissToast(oldest.id);
      }
      const id = nextId.current++;
      commit([...list.current, { ...options, id, message, tone }]);
      run(id, time);
      return id;
    },
    [commit, dismissToast, duration, errorDuration, limit, run],
  );

  const pauseToasts = useCallback(
    (pause: boolean) => {
      if (paused.current === pause) return;
      paused.current = pause;
      const now = Date.now();
      for (const [id, timer] of timers.current) {
        if (pause) {
          if (timer.handle) clearTimeout(timer.handle);
          timers.current.set(id, {
            left: timer.left - (now - timer.start),
            start: now,
            handle: null,
          });
        } else {
          run(id, timer.left);
        }
      }
    },
    [run],
  );

  useEffect(() => {
    const running = timers.current;
    const leaving = leaves.current;
    return () => {
      for (const timer of running.values()) {
        if (timer.handle) clearTimeout(timer.handle);
      }
      for (const leave of leaving) clearTimeout(leave);
    };
  }, []);

  return { toasts, showToast, dismissToast, pauseToasts };
}
