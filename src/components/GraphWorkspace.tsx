import type {
  ButtonHTMLAttributes,
  CSSProperties,
  DialogHTMLAttributes,
  HTMLAttributes,
  KeyboardEvent,
  MouseEvent,
  PointerEvent,
  Ref,
  RefObject,
  ReactNode,
  SVGAttributes,
  WheelEvent,
} from "react";
import {
  Children,
  Fragment,
  isValidElement,
  use,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  clampGraphPosition,
  clampGraphViewport,
  moveGraphPosition,
  zoomGraphViewportAtPoint,
  type GraphPoint,
  type GraphPositionBounds,
  type GraphViewportLimits,
  type GraphViewportValue,
} from "../GraphLayout.js";

import { PageSurfaceEdgeContext } from "../PageSurfaceContext.js";
import { Icon } from "./Icon.js";

function classes(...values: (string | false | null | undefined)[]) {
  return values.filter(Boolean).join(" ");
}

function hasRenderedContent(value: ReactNode): boolean {
  let found = false;
  Children.forEach(value, (child) => {
    if (
      found ||
      child === null ||
      child === undefined ||
      typeof child === "boolean"
    ) {
      return;
    }
    if (typeof child === "string" && child.length === 0) return;
    if (
      isValidElement<{ readonly children?: ReactNode }>(child) &&
      child.type === Fragment
    ) {
      found = hasRenderedContent(child.props.children);
      return;
    }
    found = true;
  });
  return found;
}

/** A native HTML or SVG graph control that supports focus and geometry. */
export type GraphControlElement = HTMLElement | SVGElement;

function isGraphControlElement(value: unknown): value is GraphControlElement {
  return value instanceof HTMLElement || value instanceof SVGElement;
}

export interface GraphWorkspaceProps extends HTMLAttributes<HTMLElement> {
  readonly toolbar?: ReactNode;
  readonly inspector?: ReactNode;
  readonly selectedControlRef?: RefObject<GraphControlElement | null>;
  readonly fullPage?: boolean;
}

/** A full-width graph surface with floating controls and an optional inspector. */
export function GraphWorkspace({
  toolbar,
  inspector,
  selectedControlRef,
  fullPage = false,
  children,
  className,
  ...props
}: GraphWorkspaceProps) {
  const edgeToEdge = use(PageSurfaceEdgeContext);
  const hostRef = useRef<HTMLElement>(null);
  useInspectorReachability(
    hostRef,
    selectedControlRef,
    inspector !== undefined && inspector !== null,
  );
  return (
    <section
      {...props}
      className={classes("od-graph-workspace", className)}
      data-edge-to-edge={edgeToEdge}
      data-full-page={fullPage}
      ref={hostRef}
    >
      {toolbar}
      <div className="od-graph-workspace-stage">{children}</div>
      {inspector}
    </section>
  );
}

export function useInspectorReachability(
  hostRef: RefObject<HTMLElement | null>,
  selectedControlRef: RefObject<GraphControlElement | null> | undefined,
  active: boolean,
) {
  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host || !active) return;
    const keepReachable = () => {
      if (host.dataset.inspectorMode !== "overlay") return;
      const focused = host.ownerDocument.activeElement;
      const control =
        focused instanceof HTMLElement &&
        focused.closest(".od-graph-workspace, .od-relationship-graph") ===
          host &&
        focused.closest(".od-graph-viewport-content")
          ? focused
          : selectedControlRef?.current;
      if (!control?.isConnected) return;
      const viewport = control.closest<HTMLElement>(
        ".od-graph-viewport, .od-relationship-graph-viewport",
      );
      const inspector = host.querySelector<HTMLElement>(
        ".od-graph-inspector[data-mode='overlay']",
      );
      if (!viewport || !inspector) return;
      const controlBounds = control.getBoundingClientRect();
      const viewportBounds = viewport.getBoundingClientRect();
      const inspectorBounds = inspector.getBoundingClientRect();
      const overlayAtStart =
        inspectorBounds.left < viewportBounds.left + viewportBounds.width / 2;
      const visibleStart = overlayAtStart
        ? Math.max(viewportBounds.left, inspectorBounds.right)
        : viewportBounds.left;
      const visibleEnd = overlayAtStart
        ? viewportBounds.right
        : Math.min(viewportBounds.right, inspectorBounds.left);
      if (controlBounds.right > visibleEnd) {
        viewport.scrollLeft += controlBounds.right - visibleEnd;
      } else if (controlBounds.left < visibleStart) {
        viewport.scrollLeft -= visibleStart - controlBounds.left;
      }
    };
    const revealFocusedContent = () => {
      if (
        host.ownerDocument.activeElement
          ?.closest(".od-graph-viewport-content")
          ?.closest(".od-graph-workspace, .od-relationship-graph") === host
      ) {
        keepReachable();
      }
    };
    host.addEventListener("focusin", revealFocusedContent);
    const mutationObserver = new MutationObserver(keepReachable);
    for (
      let ancestor: HTMLElement | null = host;
      ancestor;
      ancestor = ancestor.parentElement
    ) {
      mutationObserver.observe(ancestor, {
        attributeFilter: ["data-inspector-mode", "dir", "class", "style"],
        attributes: true,
      });
    }
    const geometryObserver =
      typeof globalThis.ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(keepReachable);
    const inspector = host.querySelector<HTMLElement>(".od-graph-inspector");
    if (inspector) geometryObserver?.observe(inspector);
    keepReachable();
    return () => {
      host.removeEventListener("focusin", revealFocusedContent);
      geometryObserver?.disconnect();
      mutationObserver.disconnect();
    };
  });
}

export interface GraphToolbarProps extends HTMLAttributes<HTMLElement> {
  readonly leading?: ReactNode;
  readonly center?: ReactNode;
  readonly actions?: ReactNode;
}

/** Floating graph controls. Each slot accepts host-owned controls and copy. */
export function GraphToolbar({
  leading,
  center,
  actions,
  className,
  ...props
}: GraphToolbarProps) {
  const edgeToEdge = use(PageSurfaceEdgeContext);
  const hasLeading = hasRenderedContent(leading);
  const hasCenter = hasRenderedContent(center);
  const hasActions = hasRenderedContent(actions);
  return (
    <header
      {...props}
      className={classes("od-graph-toolbar", className)}
      data-edge-to-edge={edgeToEdge}
      data-actions={hasActions}
      data-center={hasCenter}
      data-leading={hasLeading}
    >
      {hasLeading ? (
        <div className="od-graph-toolbar-leading">{leading}</div>
      ) : null}
      {hasCenter ? (
        <div className="od-graph-toolbar-center">{center}</div>
      ) : null}
      {hasActions ? (
        <div className="od-graph-toolbar-actions">{actions}</div>
      ) : null}
    </header>
  );
}

export interface GraphViewportControlsProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "children"
> {
  readonly onZoomIn?: () => void;
  readonly onZoomOut?: () => void;
  readonly onFitView?: () => void;
  readonly onAutomaticLayout?: () => void;
  /** Show the zoom level between the zoom buttons. A click resets the zoom. */
  readonly zoomLevel?: number;
  readonly onZoomReset?: () => void;
  readonly zoomInLabel?: string;
  readonly zoomOutLabel?: string;
  readonly fitViewLabel?: string;
  readonly automaticLayoutLabel?: string;
  readonly zoomResetLabel?: string;
  readonly zoomInDisabled?: boolean;
  readonly zoomOutDisabled?: boolean;
  readonly fitViewDisabled?: boolean;
  readonly automaticLayoutDisabled?: boolean;
  /** `compact` shows icon buttons with tooltips in one floating dock. */
  readonly variant?: "labelled" | "compact";
}

const CONTROL_ICON_SIZE = 16;

/** Shared, labelled controls for controlled graph view and layout actions. */
export function GraphViewportControls({
  onZoomIn,
  onZoomOut,
  onFitView,
  onAutomaticLayout,
  zoomLevel,
  onZoomReset,
  zoomInLabel = "Zoom in",
  zoomOutLabel = "Zoom out",
  fitViewLabel = "Fit view",
  automaticLayoutLabel = "Automatic layout",
  zoomResetLabel = "Reset zoom",
  zoomInDisabled = false,
  zoomOutDisabled = false,
  fitViewDisabled = false,
  automaticLayoutDisabled = false,
  variant = "labelled",
  className,
  ...props
}: GraphViewportControlsProps) {
  const compact = variant === "compact";
  const zoomText =
    zoomLevel === undefined || !Number.isFinite(zoomLevel)
      ? null
      : `${String(Math.round(zoomLevel * 100))}%`;
  return (
    <div
      {...props}
      aria-label={props["aria-label"] ?? "Graph view controls"}
      className={classes("od-graph-viewport-controls", className)}
      data-variant={variant}
      role={props.role ?? "group"}
    >
      {onZoomOut ? (
        <button
          aria-label={zoomOutLabel}
          data-tooltip={compact ? zoomOutLabel : undefined}
          disabled={zoomOutDisabled}
          onClick={onZoomOut}
          type="button"
        >
          {compact ? <Icon name="minus" size={CONTROL_ICON_SIZE} /> : "−"}
        </button>
      ) : null}
      {zoomText !== null ? (
        onZoomReset ? (
          <button
            aria-label={`${zoomResetLabel}: ${zoomText}`}
            className="od-graph-viewport-zoom-level"
            data-tooltip={compact ? zoomResetLabel : undefined}
            onClick={onZoomReset}
            type="button"
          >
            {zoomText}
          </button>
        ) : (
          <output aria-live="off" className="od-graph-viewport-zoom-level">
            {zoomText}
          </output>
        )
      ) : null}
      {onZoomIn ? (
        <button
          aria-label={zoomInLabel}
          data-tooltip={compact ? zoomInLabel : undefined}
          disabled={zoomInDisabled}
          onClick={onZoomIn}
          type="button"
        >
          {compact ? <Icon name="plus" size={CONTROL_ICON_SIZE} /> : "+"}
        </button>
      ) : null}
      {compact && (onFitView ?? onAutomaticLayout) ? (
        <span
          aria-hidden="true"
          className="od-graph-viewport-controls-divider"
        />
      ) : null}
      {onFitView ? (
        <button
          aria-label={compact ? fitViewLabel : undefined}
          data-tooltip={compact ? fitViewLabel : undefined}
          disabled={fitViewDisabled}
          onClick={onFitView}
          type="button"
        >
          {compact ? (
            <Icon name="fit-view" size={CONTROL_ICON_SIZE} />
          ) : (
            fitViewLabel
          )}
        </button>
      ) : null}
      {onAutomaticLayout ? (
        <button
          aria-label={compact ? automaticLayoutLabel : undefined}
          data-tooltip={compact ? automaticLayoutLabel : undefined}
          disabled={automaticLayoutDisabled}
          onClick={onAutomaticLayout}
          type="button"
        >
          {compact ? (
            <Icon name="auto-layout" size={CONTROL_ICON_SIZE} />
          ) : (
            automaticLayoutLabel
          )}
        </button>
      ) : null}
    </div>
  );
}

export type GraphViewportChangeReason =
  "keyboard" | "pointer" | "wheel" | "double-click";

/** @internal Shared content wrapper for local graph viewports. */
export function GraphViewportContent({
  children,
}: {
  readonly children: ReactNode;
}) {
  const edgeToEdge = use(PageSurfaceEdgeContext);
  if (!hasRenderedContent(children)) return null;
  return (
    <div className="od-graph-viewport-content" data-edge-to-edge={edgeToEdge}>
      {children}
    </div>
  );
}

export interface GraphViewportProps extends HTMLAttributes<HTMLDivElement> {
  /** Content before the retained canvas, at the local viewport width. Requires native scrolling; cannot be used with viewport. */
  readonly viewportContent?: ReactNode;
  readonly canvasAlignment?: "start" | "center";
  readonly canvasWidth?: number | string;
  readonly canvasHeight?: number | string;
  readonly canvasClassName?: string;
  readonly canvasProps?: Omit<HTMLAttributes<HTMLDivElement>, "children">;
  readonly viewport?: GraphViewportValue;
  readonly viewportLimits?: GraphViewportLimits;
  readonly onViewportChange?: (
    viewport: GraphViewportValue,
    reason: GraphViewportChangeReason,
  ) => void;
  readonly panStep?: number;
  readonly zoomStep?: number;
  readonly connectionMode?: boolean;
  readonly onConnectionCancel?: () => void;
  /** `zoom` makes a plain wheel zoom at the pointer; Shift+wheel pans. Default `pan`. */
  readonly wheelBehavior?: "pan" | "zoom";
  /** Zoom in at the pointer on a double click; Shift+double click zooms out. */
  readonly doubleClickZoom?: boolean;
}

const WHEEL_LINE_PX = 16;
const WHEEL_ZOOM_MAX_DELTA = 120;
const WHEEL_ZOOM_SENSITIVITY = 0.0018;
const PINCH_ZOOM_SENSITIVITY = 0.01;
const DOUBLE_CLICK_ZOOM_FACTOR = 1.6;
const GRID_BASE_PX = 24;
const GRID_MIN_PX = 12;

function wheelPixels(event: WheelEvent<HTMLDivElement>): GraphPoint {
  const scale =
    event.deltaMode === 1
      ? WHEEL_LINE_PX
      : event.deltaMode === 2
        ? event.currentTarget.clientHeight
        : 1;
  return { x: event.deltaX * scale, y: event.deltaY * scale };
}

function isInteractiveGraphTarget(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    target.closest(
      "a, button, input, select, textarea, label, [contenteditable='true']",
    ) !== null
  );
}

/** The CSS variables that keep the background grid in step with the canvas. */
function gridStyle(
  viewport: GraphViewportValue,
  style: CSSProperties | undefined,
): CSSProperties {
  let size = GRID_BASE_PX * viewport.zoom;
  while (size < GRID_MIN_PX) size *= 4;
  return {
    ...style,
    "--od-graph-grid-size": `${size.toFixed(2)}px`,
    // Each dot sits at the center of its tile: shift the tiles by half a tile
    // so that the dots fall on whole grid steps of the canvas.
    "--od-graph-grid-x": `${(viewport.x - size / 2).toFixed(1)}px`,
    "--od-graph-grid-y": `${(viewport.y - size / 2).toFixed(1)}px`,
  } as CSSProperties;
}

function pointInElement(
  event: MouseEvent<HTMLDivElement> | WheelEvent<HTMLDivElement>,
): GraphPoint {
  const bounds = event.currentTarget.getBoundingClientRect();
  return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
}

function clampWheelDelta(delta: number): number {
  return Math.max(-WHEEL_ZOOM_MAX_DELTA, Math.min(WHEEL_ZOOM_MAX_DELTA, delta));
}

/** The viewport after one wheel event, or null when the event changes nothing. */
function viewportAfterWheel(
  event: WheelEvent<HTMLDivElement>,
  viewport: GraphViewportValue,
  wheelBehavior: "pan" | "zoom",
  zoomStep: number,
  limits: GraphViewportLimits | undefined,
): GraphViewportValue | null {
  const delta = wheelPixels(event);
  const zoomWheel = wheelBehavior === "zoom";
  if (event.ctrlKey || event.metaKey) {
    if (delta.y === 0) return null;
    const zoom = zoomWheel
      ? viewport.zoom *
        Math.exp(-clampWheelDelta(delta.y) * PINCH_ZOOM_SENSITIVITY)
      : viewport.zoom + (delta.y > 0 ? -1 : 1) * zoomStep;
    return zoomGraphViewportAtPoint(
      viewport,
      zoom,
      pointInElement(event),
      limits,
    );
  }
  if (delta.x === 0 && delta.y === 0) return null;
  if (!zoomWheel) {
    return { ...viewport, x: viewport.x - delta.x, y: viewport.y - delta.y };
  }
  if (event.shiftKey) {
    return { ...viewport, x: viewport.x - (delta.x === 0 ? delta.y : delta.x) };
  }
  if (Math.abs(delta.x) > Math.abs(delta.y)) {
    return { ...viewport, x: viewport.x - delta.x };
  }
  return zoomGraphViewportAtPoint(
    viewport,
    viewport.zoom *
      Math.exp(-clampWheelDelta(delta.y) * WHEEL_ZOOM_SENSITIVITY),
    pointInElement(event),
    limits,
  );
}

/** The viewport after a double click zoom, or null on an interactive control. */
function viewportAfterDoubleClick(
  event: MouseEvent<HTMLDivElement>,
  viewport: GraphViewportValue,
  limits: GraphViewportLimits | undefined,
): GraphViewportValue | null {
  if (isInteractiveGraphTarget(event.target)) return null;
  event.preventDefault();
  const factor = event.shiftKey
    ? 1 / DOUBLE_CLICK_ZOOM_FACTOR
    : DOUBLE_CLICK_ZOOM_FACTOR;
  return zoomGraphViewportAtPoint(
    viewport,
    viewport.zoom * factor,
    pointInElement(event),
    limits,
  );
}

interface GraphPointerPan {
  pointerId: number;
  clientX: number;
  clientY: number;
  viewport: GraphViewportValue;
}

function usePreventGraphWheelDefault(
  viewportRef: RefObject<HTMLDivElement | null>,
  enabled: boolean,
) {
  useLayoutEffect(() => {
    const element = viewportRef.current;
    if (!element || !enabled) return;
    const preventNativeWheel = (event: globalThis.WheelEvent) => {
      if (
        event.target instanceof Node &&
        element.contains(event.target) &&
        (event.deltaX !== 0 || event.deltaY !== 0)
      ) {
        event.preventDefault();
      }
    };
    // A non-passive listener is required because React wheel listeners cannot cancel page zoom.
    // react-doctor-disable-next-line client-passive-event-listeners, react-doctor/client-passive-event-listeners
    element.ownerDocument.addEventListener("wheel", preventNativeWheel, {
      passive: false,
    });
    return () => {
      element.ownerDocument.removeEventListener("wheel", preventNativeWheel);
    };
  }, [enabled, viewportRef]);
}

/** A scrollable or controlled pan-and-zoom viewport for graph content. */
export function GraphViewport({
  viewportContent,
  canvasAlignment = "start",
  canvasWidth,
  canvasHeight,
  canvasClassName,
  canvasProps,
  viewport,
  viewportLimits,
  onViewportChange,
  panStep = 24,
  zoomStep = 0.1,
  connectionMode = false,
  onConnectionCancel,
  wheelBehavior = "pan",
  doubleClickZoom = false,
  children,
  className,
  onClick,
  onDoubleClick,
  onKeyDown,
  onLostPointerCapture,
  onPointerCancel,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onWheel,
  role: suppliedRole,
  style,
  ...props
}: GraphViewportProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const pointerPanRef = useRef<GraphPointerPan | null>(null);
  const pointerMovedRef = useRef(false);
  if (viewport !== undefined && hasRenderedContent(viewportContent)) {
    throw new Error(
      "Graph viewport content requires native scrolling; omit viewport.",
    );
  }
  if (!Number.isFinite(panStep) || panStep <= 0) {
    throw new Error("Graph viewport pan step must be finite and positive.");
  }
  if (!Number.isFinite(zoomStep) || zoomStep <= 0) {
    throw new Error("Graph viewport zoom step must be finite and positive.");
  }
  const controlledViewport = viewport
    ? clampGraphViewport(viewport, viewportLimits)
    : undefined;
  const panZoomEnabled = controlledViewport !== undefined;
  usePreventGraphWheelDefault(viewportRef, panZoomEnabled);
  useLayoutEffect(() => {
    if (pointerPanRef.current && controlledViewport) {
      pointerPanRef.current.viewport = controlledViewport;
    }
  }, [controlledViewport]);
  const canvasStyle: CSSProperties = {
    ...canvasProps?.style,
    height: canvasHeight,
    transform: controlledViewport
      ? `translate(${String(controlledViewport.x)}px, ${String(controlledViewport.y)}px) scale(${String(controlledViewport.zoom)})`
      : canvasProps?.style?.transform,
    transformOrigin: controlledViewport
      ? "0 0"
      : canvasProps?.style?.transformOrigin,
    width: canvasWidth,
  };

  function reportViewportChange(
    next: GraphViewportValue,
    reason: GraphViewportChangeReason,
  ) {
    const safeNext = clampGraphViewport(next, viewportLimits);
    if (
      safeNext.x !== controlledViewport?.x ||
      safeNext.y !== controlledViewport.y ||
      safeNext.zoom !== controlledViewport.zoom
    ) {
      onViewportChange?.(safeNext, reason);
    }
    return safeNext;
  }

  function zoomAtCenter(element: HTMLDivElement, zoom: number) {
    if (!controlledViewport) return;
    reportViewportChange(
      zoomGraphViewportAtPoint(
        controlledViewport,
        zoom,
        { x: element.clientWidth / 2, y: element.clientHeight / 2 },
        viewportLimits,
      ),
      "keyboard",
    );
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === "Escape" && connectionMode && onConnectionCancel) {
      event.preventDefault();
      onConnectionCancel();
      return;
    }
    if (!controlledViewport) return;
    const movementByKey: Record<string, GraphPoint | undefined> = {
      ArrowDown: { x: 0, y: panStep },
      ArrowLeft: { x: -panStep, y: 0 },
      ArrowRight: { x: panStep, y: 0 },
      ArrowUp: { x: 0, y: -panStep },
    };
    const movement = movementByKey[event.key];
    if (movement) {
      event.preventDefault();
      reportViewportChange(
        {
          ...controlledViewport,
          x: controlledViewport.x + movement.x,
          y: controlledViewport.y + movement.y,
        },
        "keyboard",
      );
      return;
    }
    if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      zoomAtCenter(event.currentTarget, controlledViewport.zoom + zoomStep);
    } else if (event.key === "-" || event.key === "_") {
      event.preventDefault();
      zoomAtCenter(event.currentTarget, controlledViewport.zoom - zoomStep);
    }
  }

  function isGraphBackground(target: EventTarget | null) {
    return (
      target instanceof Element &&
      (target.classList.contains("od-graph-viewport") ||
        target.classList.contains("od-graph-canvas"))
    );
  }

  function runViewportBackgroundAction(event: MouseEvent<HTMLDivElement>) {
    if (pointerMovedRef.current) {
      pointerMovedRef.current = false;
      event.preventDefault();
      return;
    }
    onClick?.(event);
    if (
      !event.defaultPrevented &&
      connectionMode &&
      onConnectionCancel &&
      isGraphBackground(event.target)
    ) {
      onConnectionCancel();
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    onPointerDown?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      !controlledViewport ||
      !isGraphBackground(event.target)
    ) {
      return;
    }
    pointerPanRef.current = {
      pointerId: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      viewport: controlledViewport,
    };
    pointerMovedRef.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    onPointerMove?.(event);
    const pointerPan = pointerPanRef.current;
    if (event.defaultPrevented || pointerPan?.pointerId !== event.pointerId) {
      return;
    }
    if (
      event.clientX !== pointerPan.clientX ||
      event.clientY !== pointerPan.clientY
    ) {
      pointerMovedRef.current = true;
    }
    event.preventDefault();
    const safeNext = reportViewportChange(
      {
        ...pointerPan.viewport,
        x: pointerPan.viewport.x + event.clientX - pointerPan.clientX,
        y: pointerPan.viewport.y + event.clientY - pointerPan.clientY,
      },
      "pointer",
    );
    pointerPan.clientX = event.clientX;
    pointerPan.clientY = event.clientY;
    pointerPan.viewport = safeNext;
  }

  function finishPointerPan(event: PointerEvent<HTMLDivElement>) {
    const pointerPan = pointerPanRef.current;
    if (pointerPan?.pointerId === event.pointerId) {
      pointerPanRef.current = null;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    }
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    onPointerUp?.(event);
    finishPointerPan(event);
  }

  function handlePointerCancel(event: PointerEvent<HTMLDivElement>) {
    onPointerCancel?.(event);
    finishPointerPan(event);
    pointerMovedRef.current = false;
  }

  function handleLostPointerCapture(event: PointerEvent<HTMLDivElement>) {
    onLostPointerCapture?.(event);
    if (pointerPanRef.current?.pointerId === event.pointerId) {
      pointerPanRef.current = null;
    }
  }

  function changeViewportFromWheel(event: WheelEvent<HTMLDivElement>) {
    onWheel?.(event);
    if (event.defaultPrevented || !controlledViewport) return;
    const next = viewportAfterWheel(
      event,
      controlledViewport,
      wheelBehavior,
      zoomStep,
      viewportLimits,
    );
    if (next) reportViewportChange(next, "wheel");
  }

  function handleDoubleClick(event: MouseEvent<HTMLDivElement>) {
    onDoubleClick?.(event);
    const next =
      doubleClickZoom && controlledViewport && !event.defaultPrevented
        ? viewportAfterDoubleClick(event, controlledViewport, viewportLimits)
        : null;
    if (next) reportViewportChange(next, "double-click");
  }

  const viewportSemanticProps: HTMLAttributes<HTMLDivElement> = {
    role: suppliedRole ?? (controlledViewport ? "application" : "region"),
  };

  return (
    <div
      aria-label="Graph viewport"
      role="application"
      {...props}
      {...viewportSemanticProps}
      className={classes("od-graph-viewport", className)}
      data-canvas-alignment={canvasAlignment}
      data-connection-mode={connectionMode}
      data-pan-zoom={controlledViewport !== undefined}
      data-wheel={controlledViewport ? wheelBehavior : undefined}
      onClick={runViewportBackgroundAction}
      onDoubleClick={handleDoubleClick}
      onKeyDown={handleKeyDown}
      onLostPointerCapture={handleLostPointerCapture}
      onPointerCancel={handlePointerCancel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onWheel={changeViewportFromWheel}
      ref={viewportRef}
      style={controlledViewport ? gridStyle(controlledViewport, style) : style}
      tabIndex={controlledViewport ? (props.tabIndex ?? 0) : props.tabIndex}
    >
      <GraphViewportContent>{viewportContent}</GraphViewportContent>
      <div
        {...canvasProps}
        className={classes(
          "od-graph-canvas",
          canvasClassName,
          canvasProps?.className,
        )}
        data-alignment={canvasAlignment}
        role={canvasProps?.role ?? "group"}
        style={canvasStyle}
      >
        {children}
      </div>
    </div>
  );
}

export interface GraphEmptyStateProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "title"
> {
  readonly icon: ReactNode;
  readonly title: ReactNode;
  readonly description: ReactNode;
  readonly actions?: ReactNode;
  readonly headingLevel?: "h2" | "h3";
}

/** An accessible empty state for a graph canvas. */
export function GraphEmptyState({
  actions,
  className,
  description,
  headingLevel = "h2",
  icon,
  role = "status",
  title,
  ...props
}: GraphEmptyStateProps) {
  const edgeToEdge = use(PageSurfaceEdgeContext);
  const titleId = useId();
  const Heading = headingLevel;
  return (
    <div
      {...props}
      aria-labelledby={props["aria-labelledby"] ?? titleId}
      className={classes("od-graph-empty-state", className)}
      data-edge-to-edge={edgeToEdge}
      role={role}
    >
      <span aria-hidden="true" className="od-graph-empty-state-icon">
        {icon}
      </span>
      <div className="od-graph-empty-state-copy">
        <Heading id={titleId}>{title}</Heading>
        <div className="od-graph-empty-state-description">{description}</div>
      </div>
      {actions ? (
        <div className="od-graph-empty-state-actions">{actions}</div>
      ) : null}
    </div>
  );
}

export type GraphNodeTone =
  "neutral" | "lime" | "blue" | "purple" | "coral" | "amber";

export interface GraphNodeProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "title"
> {
  readonly ref?: Ref<HTMLButtonElement>;
  readonly x: number;
  readonly y: number;
  readonly title: ReactNode;
  readonly eyebrow?: ReactNode;
  readonly icon?: ReactNode;
  readonly meta?: ReactNode;
  readonly selected?: boolean;
  readonly dragging?: boolean;
  readonly dropTarget?: boolean;
  readonly root?: boolean;
  readonly tone?: GraphNodeTone;
  readonly onPositionChange?: (
    position: GraphPoint,
    reason: "keyboard" | "pointer",
  ) => void;
  readonly positionBounds?: GraphPositionBounds;
  readonly keyboardMoveStep?: number;
  readonly viewportZoom?: number;
  readonly connectionTarget?: boolean;
  readonly onConnectionTarget?: () => void;
}

interface GraphNodePointerMove {
  pointerId: number;
  clientX: number;
  clientY: number;
  position: GraphPoint;
}

/** An accessible, controlled graph node with pointer and keyboard movement. */
export function GraphNode({
  x,
  y,
  title,
  eyebrow,
  icon,
  meta,
  selected = false,
  dragging = false,
  dropTarget = false,
  root = false,
  tone = "neutral",
  onPositionChange,
  positionBounds,
  keyboardMoveStep = 16,
  viewportZoom = 1,
  connectionTarget = false,
  onConnectionTarget,
  className,
  style,
  type = "button",
  onClick,
  onKeyDown,
  onLostPointerCapture,
  onPointerCancel,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  ...props
}: GraphNodeProps) {
  const pointerMoveRef = useRef<GraphNodePointerMove | null>(null);
  const pointerMovedRef = useRef(false);
  if (!Number.isFinite(keyboardMoveStep) || keyboardMoveStep <= 0) {
    throw new Error(
      "Graph node keyboard movement step must be finite and positive.",
    );
  }
  if (!Number.isFinite(viewportZoom) || viewportZoom <= 0) {
    throw new Error("Graph node viewport zoom must be finite and positive.");
  }
  useLayoutEffect(() => {
    if (pointerMoveRef.current) {
      pointerMoveRef.current.position = { x, y };
    }
  }, [x, y]);

  function reportPosition(
    position: GraphPoint,
    reason: "keyboard" | "pointer",
  ) {
    const safePosition = positionBounds
      ? clampGraphPosition(position, positionBounds)
      : position;
    if (safePosition.x !== x || safePosition.y !== y) {
      onPositionChange?.(safePosition, reason);
    }
    return safePosition;
  }

  function runNodeAction(event: MouseEvent<HTMLButtonElement>) {
    if (pointerMovedRef.current) {
      pointerMovedRef.current = false;
      event.preventDefault();
      return;
    }
    if (connectionTarget && onConnectionTarget) {
      event.preventDefault();
      onConnectionTarget();
      return;
    }
    onClick?.(event);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented || !onPositionChange) return;
    const screenStep = keyboardMoveStep / viewportZoom;
    const movementByKey: Record<string, GraphPoint | undefined> = {
      ArrowDown: { x: 0, y: screenStep },
      ArrowLeft: { x: -screenStep, y: 0 },
      ArrowRight: { x: screenStep, y: 0 },
      ArrowUp: { x: 0, y: -screenStep },
    };
    const movement = movementByKey[event.key];
    if (!movement) return;
    event.preventDefault();
    reportPosition(
      moveGraphPosition({ x, y }, movement, positionBounds),
      "keyboard",
    );
  }

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    onPointerDown?.(event);
    if (event.defaultPrevented || event.button !== 0 || !onPositionChange) {
      return;
    }
    pointerMovedRef.current = false;
    pointerMoveRef.current = {
      pointerId: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      position: { x, y },
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: PointerEvent<HTMLButtonElement>) {
    onPointerMove?.(event);
    const pointerMove = pointerMoveRef.current;
    if (event.defaultPrevented || pointerMove?.pointerId !== event.pointerId) {
      return;
    }
    const delta = {
      x: (event.clientX - pointerMove.clientX) / viewportZoom,
      y: (event.clientY - pointerMove.clientY) / viewportZoom,
    };
    if (delta.x !== 0 || delta.y !== 0) pointerMovedRef.current = true;
    event.preventDefault();
    const safePosition = reportPosition(
      moveGraphPosition(pointerMove.position, delta, positionBounds),
      "pointer",
    );
    pointerMove.clientX = event.clientX;
    pointerMove.clientY = event.clientY;
    pointerMove.position = safePosition;
  }

  function finishPointerMove(event: PointerEvent<HTMLButtonElement>) {
    const pointerMove = pointerMoveRef.current;
    if (pointerMove?.pointerId === event.pointerId) {
      pointerMoveRef.current = null;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    }
  }

  function handlePointerUp(event: PointerEvent<HTMLButtonElement>) {
    onPointerUp?.(event);
    finishPointerMove(event);
  }

  function handlePointerCancel(event: PointerEvent<HTMLButtonElement>) {
    onPointerCancel?.(event);
    finishPointerMove(event);
    pointerMovedRef.current = false;
  }

  function handleLostPointerCapture(event: PointerEvent<HTMLButtonElement>) {
    onLostPointerCapture?.(event);
    if (pointerMoveRef.current?.pointerId === event.pointerId) {
      pointerMoveRef.current = null;
    }
  }

  return (
    <button
      {...props}
      aria-pressed={props["aria-pressed"] ?? selected}
      className={classes("od-graph-node", className)}
      data-connection-target={connectionTarget}
      data-root={root}
      data-selected={selected}
      data-dragging={dragging}
      data-drop-target={dropTarget}
      data-tone={tone}
      onClick={runNodeAction}
      onKeyDown={handleKeyDown}
      onLostPointerCapture={handleLostPointerCapture}
      onPointerCancel={handlePointerCancel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{
        ...style,
        transform: `translate(${String(x)}px, ${String(y)}px)`,
      }}
      type={type}
    >
      {icon ? <span className="od-graph-node-icon">{icon}</span> : null}
      <span className="od-graph-node-copy">
        {eyebrow ? (
          <span className="od-graph-node-eyebrow">{eyebrow}</span>
        ) : null}{" "}
        <strong className="od-graph-node-title">{title}</strong>{" "}
        {meta ? <span className="od-graph-node-meta">{meta}</span> : null}
      </span>
    </button>
  );
}

export interface GraphNodeActionProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "title"
> {
  readonly x: number;
  readonly y: number;
  readonly viewportZoom?: number;
  readonly variant?: "icon" | "text";
  readonly "aria-label": string;
}

/** A separately focusable graph action that a host can place by one node. */
export function GraphNodeAction({
  x,
  y,
  viewportZoom = 1,
  variant = "icon",
  className,
  style,
  type = "button",
  ...props
}: GraphNodeActionProps) {
  if (!Number.isFinite(viewportZoom) || viewportZoom <= 0) {
    throw new Error(
      "Graph node action viewport zoom must be finite and positive.",
    );
  }
  return (
    <button
      {...props}
      className={classes("od-graph-node-action", className)}
      data-variant={variant}
      style={{
        ...style,
        transform: `translate(${String(x)}px, ${String(y)}px) scale(${String(1 / viewportZoom)})`,
        transformOrigin: "0 0",
      }}
      type={type}
    />
  );
}

export interface GraphEdgesProps extends SVGAttributes<SVGSVGElement> {
  readonly width?: number | string;
  readonly height?: number | string;
}

/** The SVG layer below graph nodes. */
export function GraphEdges({
  width = "100%",
  height = "100%",
  className,
  children,
  ...props
}: GraphEdgesProps) {
  return (
    <svg
      {...props}
      className={classes("od-graph-edges", className)}
      height={height}
      width={width}
    >
      {children}
    </svg>
  );
}

interface GraphEdgeBaseProps extends Omit<
  SVGAttributes<SVGGElement>,
  "onSelect"
> {
  readonly ref?: Ref<SVGGElement>;
  readonly path: string;
  readonly label?: string;
  readonly labelX?: number;
  readonly labelY?: number;
  readonly selected?: boolean;
  readonly dashed?: boolean;
  readonly directed?: boolean;
}

export type GraphEdgeProps = GraphEdgeBaseProps &
  (
    | { readonly onSelect: () => void; readonly "aria-label": string }
    | { readonly onSelect?: undefined }
  );

/** One visual graph connection. Supply onSelect and an aria-label for an interactive edge. */
export function GraphEdge({
  path,
  label,
  labelX,
  labelY,
  selected = false,
  dashed = false,
  directed = false,
  onSelect,
  className,
  onKeyDown,
  ...props
}: GraphEdgeProps) {
  const markerId = useId().replaceAll(":", "");
  function handleKeyDown(event: KeyboardEvent<SVGGElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented || !onSelect) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect();
    }
  }

  const interactiveProps = onSelect
    ? { role: "button", tabIndex: props.tabIndex ?? 0 }
    : { "aria-hidden": true as const };

  return (
    <g
      {...props}
      {...interactiveProps}
      className={classes("od-graph-edge", className)}
      data-dashed={dashed}
      data-directed={directed}
      data-selected={selected}
      onClick={onSelect}
      onKeyDown={handleKeyDown}
    >
      {directed ? (
        <defs>
          <marker
            id={markerId}
            markerHeight="8"
            markerUnits="strokeWidth"
            markerWidth="8"
            orient="auto"
            refX="7"
            refY="4"
            viewBox="0 0 8 8"
          >
            <path className="od-graph-edge-arrow" d="M 0 0 L 8 4 L 0 8 z" />
          </marker>
        </defs>
      ) : null}
      <path className="od-graph-edge-target" d={path} />
      <path
        className="od-graph-edge-line"
        d={path}
        markerEnd={directed ? `url(#${markerId})` : undefined}
      />
      {label && labelX !== undefined && labelY !== undefined ? (
        <g className="od-graph-edge-label">
          <text x={labelX} y={labelY}>
            {label}
          </text>
        </g>
      ) : null}
    </g>
  );
}

export interface GraphBundledLinkProps extends Omit<
  SVGAttributes<SVGGElement>,
  "onSelect"
> {
  readonly pathA: string;
  readonly pathB: string;
  readonly junctionX: number;
  readonly junctionY: number;
  readonly label: string;
  readonly endpointALabel?: string;
  readonly endpointBLabel?: string;
  readonly selected?: boolean;
  readonly onSelect: () => void;
  /** Include the visible text in its order: endpoint A, label, endpoint B. */
  readonly "aria-label": string;
}

/** One selectable link junction with labelled endpoint A and B branches. */
export function GraphBundledLink({
  pathA,
  pathB,
  junctionX,
  junctionY,
  label,
  endpointALabel = "A",
  endpointBLabel = "B",
  selected = false,
  onSelect,
  className,
  onKeyDown,
  ...props
}: GraphBundledLinkProps) {
  function handleKeyDown(event: KeyboardEvent<SVGGElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect();
    }
  }

  return (
    <g
      {...props}
      aria-pressed={props["aria-pressed"] ?? selected}
      className={classes("od-graph-bundled-link", className)}
      data-selected={selected}
      onClick={onSelect}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={props.tabIndex ?? 0}
    >
      <path className="od-graph-bundled-link-target" d={pathA} />
      <path className="od-graph-bundled-link-target" d={pathB} />
      <path
        className="od-graph-bundled-link-branch"
        d={pathA}
        data-endpoint="A"
      />
      <path
        className="od-graph-bundled-link-branch"
        d={pathB}
        data-endpoint="B"
      />
      <g
        className="od-graph-bundled-link-junction"
        transform={`translate(${String(junctionX)} ${String(junctionY)})`}
      >
        <rect height="40" rx="8" width="112" x="-56" y="-20" />
        <text className="od-graph-bundled-link-endpoint" x="-45" y="4">
          {endpointALabel}
        </text>{" "}
        <text className="od-graph-bundled-link-label" x="0" y="4">
          {label}
        </text>{" "}
        <text className="od-graph-bundled-link-endpoint" x="45" y="4">
          {endpointBLabel}
        </text>
      </g>
    </g>
  );
}

export interface GraphInspectorProps extends Omit<
  DialogHTMLAttributes<HTMLDialogElement>,
  "onClose" | "open" | "title"
> {
  readonly activationKey?: string | number;
  readonly title: ReactNode;
  readonly eyebrow?: ReactNode;
  readonly icon?: ReactNode;
  readonly actions?: ReactNode;
  readonly onClose: () => void;
  readonly closeLabel?: string;
  readonly closeDisabled?: boolean;
  readonly returnFocusRef?: RefObject<GraphControlElement | null>;
  readonly tone?: GraphNodeTone;
}

function restoreInspectorFocus(target: GraphControlElement | null) {
  if (!target?.isConnected) return;
  const apply = () => {
    if (!document.hasFocus()) return;
    const active = document.activeElement;
    if (
      isGraphControlElement(active) &&
      active !== document.body &&
      active !== document.documentElement
    )
      return;
    if (target.isConnected) target.focus({ preventScroll: true });
  };
  apply();
  if (typeof requestAnimationFrame === "function")
    requestAnimationFrame(() => requestAnimationFrame(apply));
}

function findInspectorFocusFallback(
  inspector: HTMLDialogElement,
): GraphControlElement | null {
  const host = inspector.parentElement?.closest<HTMLElement>(
    ".od-graph-workspace, .od-relationship-graph",
  );
  if (!host) return null;
  const selectors = [
    ":is(.od-graph-viewport, .od-relationship-graph-viewport) [data-selected='true']:not(:disabled)",
    ":is(.od-graph-viewport, .od-relationship-graph-viewport) [tabindex='0']:not(:disabled)",
    ":is(.od-graph-viewport, .od-relationship-graph-viewport) :is(button:not(:disabled), a[href], [tabindex]:not([tabindex='-1']))",
  ];
  for (const selector of selectors) {
    const target = host.querySelector(selector);
    if (isGraphControlElement(target) && target.isConnected) return target;
  }
  return null;
}

function isModalDialog(inspector: HTMLDialogElement) {
  try {
    return inspector.matches(":modal");
  } catch {
    return false;
  }
}

function hasForegroundModal(inspector: HTMLDialogElement) {
  return [
    ...inspector.ownerDocument.querySelectorAll<HTMLDialogElement>(
      "dialog[open]",
    ),
  ].some(
    (dialog) =>
      dialog !== inspector &&
      !dialog.contains(inspector) &&
      isModalDialog(dialog),
  );
}

function focusInspector(
  inspector: HTMLDialogElement,
  heading: HTMLElement | null,
) {
  if (hasForegroundModal(inspector)) return;
  const initialFocus =
    heading ??
    inspector.querySelector<HTMLElement>("[data-graph-inspector-close]") ??
    inspector.querySelector<HTMLElement>(
      "button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [href], [tabindex]:not([tabindex='-1'])",
    ) ??
    inspector;
  initialFocus.focus({ preventScroll: true });
}

function updateInspectorTitleFit(
  inspector: HTMLDialogElement,
  titleHeightRef: { current: number },
) {
  const header = inspector.querySelector<HTMLElement>(
    ".od-graph-inspector-header",
  );
  const content = inspector.querySelector<HTMLElement>(
    ".od-graph-inspector-content",
  );
  const body = inspector.querySelector<HTMLElement>(".od-graph-inspector-body");
  const footer = inspector.querySelector<HTMLElement>(
    ".od-graph-inspector-actions",
  );
  if (!header || !content || !body) return content;
  const rem = Number.parseFloat(
    getComputedStyle(document.documentElement).fontSize,
  );
  const contentStyle = getComputedStyle(content);
  const frameStyle = getComputedStyle(inspector);
  const available =
    (inspector.dataset.mode === "sheet"
      ? Number.parseFloat(frameStyle.maxHeight)
      : inspector.getBoundingClientRect().height) -
    Number.parseFloat(frameStyle.borderTopWidth) -
    Number.parseFloat(frameStyle.borderBottomWidth);
  const wasScrollingTitle = inspector.dataset.scrollTitle === "true";
  const previousScrollTop = body.scrollTop;
  const previousHeaderHeight =
    titleHeightRef.current || header.getBoundingClientRect().height;
  // Measure the default header width without changing the active scroll region.
  const headerStyle = getComputedStyle(header);
  const gutter =
    body.getBoundingClientRect().width - header.getBoundingClientRect().width;
  const previousWidth = header.style.width;
  if (wasScrollingTitle && gutter > 0) {
    header.style.width = `${String(Number.parseFloat(headerStyle.width) + gutter)}px`;
  }
  const naturalHeaderHeight = header.getBoundingClientRect().height;
  if (wasScrollingTitle && gutter > 0) {
    header.style.width = previousWidth;
    body.scrollTop = previousScrollTop;
  }
  const required =
    naturalHeaderHeight +
    (footer?.getBoundingClientRect().height ?? 0) +
    Number.parseFloat(contentStyle.paddingTop) +
    Number.parseFloat(contentStyle.paddingBottom) +
    2.75 * rem;
  const scrollTitle = required > available;
  if (scrollTitle !== wasScrollingTitle) {
    const offset = wasScrollingTitle
      ? previousScrollTop - previousHeaderHeight
      : content.scrollTop;
    const wasScrolled = wasScrollingTitle
      ? previousScrollTop > 0
      : content.scrollTop > 0;
    inspector.dataset.scrollTitle = String(scrollTitle);
    if (scrollTitle) {
      content.scrollTop = 0;
      body.scrollTop = wasScrolled
        ? header.getBoundingClientRect().height + offset
        : 0;
    } else {
      body.scrollTop = 0;
      content.scrollTop = Math.max(0, offset);
    }
  } else if (scrollTitle && previousScrollTop > previousHeaderHeight) {
    body.scrollTop =
      previousScrollTop +
      header.getBoundingClientRect().height -
      previousHeaderHeight;
  }
  titleHeightRef.current = header.getBoundingClientRect().height;
  return scrollTitle ? body : content;
}

type GraphInspectorMode = "split" | "overlay" | "sheet";

function useGraphInspectorMode(
  inspectorRef: RefObject<HTMLDialogElement | null>,
  headingRef: RefObject<HTMLHeadingElement | null>,
) {
  const [mode, setMode] = useState<GraphInspectorMode>("overlay");
  const modeRef = useRef<GraphInspectorMode>("overlay");
  const titleHeightRef = useRef(0);
  const modeTransitionRef = useRef<{
    readonly focus: GraphControlElement | null;
    readonly focusWasInside: boolean;
    readonly scrollTop: number;
    readonly bodyScrollTop: number;
  } | null>(null);
  const deferredScrollRef = useRef<{
    offset: number;
    wasScrolled: boolean;
  } | null>(null);
  const lastInspectorFocusRef = useRef<GraphControlElement | null>(null);

  useLayoutEffect(() => {
    const handleFocusIn = (event: FocusEvent) => {
      const inspector = inspectorRef.current;
      const target = event.target;
      if (!inspector || !isGraphControlElement(target)) return;
      lastInspectorFocusRef.current = inspector.contains(target)
        ? target
        : null;
    };
    document.addEventListener("focusin", handleFocusIn);
    return () => {
      document.removeEventListener("focusin", handleFocusIn);
    };
  }, [inspectorRef]);

  // react-doctor-disable-next-line react-doctor/effect-needs-cleanup -- The cleanup disconnects both observers and removes the probe.
  useLayoutEffect(() => {
    const inspector = inspectorRef.current;
    const host = inspector?.parentElement?.closest<HTMLElement>(
      ".od-graph-workspace, .od-relationship-graph",
    );
    if (!inspector || !host) return;
    const remProbe = document.createElement("span");
    remProbe.ariaHidden = "true";
    remProbe.className = "od-graph-inspector-rem-probe";
    host.append(remProbe);
    const observedRegions = new Set<Element>();
    const updateMode = () => {
      const disabledFocus = lastInspectorFocusRef.current;
      if (
        isModalDialog(inspector) &&
        (document.activeElement === document.body ||
          document.activeElement === disabledFocus) &&
        disabledFocus?.matches(":disabled") &&
        inspector.contains(disabledFocus)
      ) {
        headingRef.current?.focus({ preventScroll: true });
      }
      const currentControls = new Set(
        [
          ...host.querySelectorAll<HTMLElement>(
            ".od-graph-toolbar, .od-relationship-graph-search",
          ),
        ].filter(
          (control) =>
            control.closest(".od-graph-workspace, .od-relationship-graph") ===
              host && !inspector.contains(control),
        ),
      );
      const contentRegion = inspector.querySelector<HTMLElement>(
        ".od-graph-inspector-content",
      );
      const currentRegions = new Set<Element>([
        ...currentControls,
        ...inspector.querySelectorAll<HTMLElement>(
          ".od-graph-inspector-header, .od-graph-inspector-actions, .od-graph-inspector-body",
        ),
        ...(contentRegion ? [contentRegion, ...contentRegion.children] : []),
      ]);
      for (const region of observedRegions) {
        if (!currentRegions.has(region)) {
          observer?.unobserve(region);
          observedRegions.delete(region);
        }
      }
      for (const region of currentRegions) {
        if (!observedRegions.has(region)) {
          observedRegions.add(region);
          observer?.observe(region);
        }
      }
      const hostStart = host.getBoundingClientRect().top + host.clientTop;
      let controlsEnd = 0;
      for (const control of currentControls) {
        if (control.getClientRects().length > 0) {
          controlsEnd = Math.max(
            controlsEnd,
            control.getBoundingClientRect().bottom - hostStart,
          );
        }
      }
      const measuredEnd = `${String(controlsEnd)}px`;
      if (
        inspector.style.getPropertyValue(
          "--od-graph-inspector-controls-end",
        ) !== measuredEnd
      ) {
        inspector.style.setProperty(
          "--od-graph-inspector-controls-end",
          measuredEnd,
        );
      }
      const width = host.clientWidth;
      const rootFontSize = Number.parseFloat(
        getComputedStyle(document.documentElement).fontSize,
      );
      const nextMode =
        width >= 69 * rootFontSize
          ? "split"
          : width > 48 * rootFontSize
            ? "overlay"
            : "sheet";
      const scrollRegion = updateInspectorTitleFit(inspector, titleHeightRef);
      if (contentRegion && scrollRegion) {
        const hasKeyboardControl = [
          ...contentRegion.querySelectorAll<HTMLElement | SVGElement>(
            "button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]",
          ),
        ].some(
          (control) =>
            control.tabIndex >= 0 &&
            !control.matches(":disabled") &&
            control.getClientRects().length > 0 &&
            getComputedStyle(control).visibility === "visible",
        );
        const needsKeyboardScroll =
          scrollRegion.scrollHeight > scrollRegion.clientHeight &&
          !hasKeyboardControl;
        if (needsKeyboardScroll && contentRegion.tabIndex !== 0) {
          contentRegion.tabIndex = 0;
        } else if (!needsKeyboardScroll && contentRegion.tabIndex === 0) {
          contentRegion.tabIndex = -1;
        }
      }
      host.dataset.inspectorMode = nextMode;
      if (nextMode === modeRef.current) return;
      const content = inspector.querySelector<HTMLElement>(
        ".od-graph-inspector-content",
      );
      const active = document.activeElement;
      const activeIsInside =
        isGraphControlElement(active) && inspector.contains(active);
      const lastInspectorFocus = lastInspectorFocusRef.current;
      const focusWasInside =
        activeIsInside ||
        (active === document.body &&
          lastInspectorFocus !== null &&
          !lastInspectorFocus.isConnected);
      modeTransitionRef.current = {
        focus: activeIsInside ? active : lastInspectorFocus,
        focusWasInside,
        scrollTop: content?.scrollTop ?? 0,
        bodyScrollTop:
          inspector.querySelector(".od-graph-inspector-body")?.scrollTop ?? 0,
      };
      modeRef.current = nextMode;
      setMode(nextMode);
    };
    const observer =
      typeof globalThis.ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(updateMode);
    observer?.observe(host);
    observer?.observe(inspector);
    observer?.observe(remProbe);
    const controlsObserver = new MutationObserver(updateMode);
    controlsObserver.observe(host, {
      childList: true,
      characterData: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["disabled", "hidden", "tabindex"],
    });
    updateMode();
    return () => {
      observer?.disconnect();
      controlsObserver.disconnect();
      inspector.style.removeProperty("--od-graph-inspector-controls-end");
      remProbe.remove();
      delete host.dataset.inspectorMode;
    };
  }, [headingRef, inspectorRef]);

  useLayoutEffect(() => {
    const inspector = inspectorRef.current;
    if (!inspector) return;
    // A layout change must not promote this inspector above an active modal.
    // Apply the latest native mode only after the foreground modal leaves.
    const applyMode = () => {
      if (!inspector.isConnected) return;
      const blocked = hasForegroundModal(inspector);
      const content = inspector.querySelector<HTMLElement>(
        ".od-graph-inspector-content",
      );
      const transition = modeTransitionRef.current;
      modeTransitionRef.current = null;
      const body = inspector.querySelector<HTMLElement>(
        ".od-graph-inspector-body",
      );
      const contentScrollTop = transition?.scrollTop ?? content?.scrollTop ?? 0;
      const bodyScrollTop = transition?.bodyScrollTop ?? body?.scrollTop ?? 0;
      // Keep a details offset, not offsets tied to one scroll region. A title
      // can enter or leave the scrolling body while a modal covers it.
      if (blocked && deferredScrollRef.current === null) {
        const scrollTitle = inspector.dataset.scrollTitle === "true";
        deferredScrollRef.current = {
          offset: scrollTitle
            ? bodyScrollTop - titleHeightRef.current
            : contentScrollTop,
          wasScrolled: scrollTitle ? bodyScrollTop > 0 : contentScrollTop > 0,
        };
      }
      const deferredScroll = deferredScrollRef.current;
      if (!blocked) deferredScrollRef.current = null;
      const currentFocus = inspector.ownerDocument.activeElement;
      const previousFocus =
        isGraphControlElement(currentFocus) && inspector.contains(currentFocus)
          ? currentFocus
          : transition?.focus;
      const isModal = isModalDialog(inspector);
      if (!blocked) {
        if (
          mode === "sheet" &&
          !isModal &&
          typeof inspector.showModal === "function"
        ) {
          if (inspector.open) inspector.close();
          inspector.showModal();
        } else if (mode !== "sheet" && isModal) {
          inspector.close();
          if (typeof inspector.show === "function") inspector.show();
        } else if (!inspector.open && typeof inspector.show === "function") {
          inspector.show();
        }
      }
      if (content) content.scrollTop = contentScrollTop;
      if (body) body.scrollTop = bodyScrollTop;
      updateInspectorTitleFit(inspector, titleHeightRef);
      if (deferredScroll) {
        if (inspector.dataset.scrollTitle === "true") {
          if (body)
            body.scrollTop = deferredScroll.wasScrolled
              ? Math.max(0, titleHeightRef.current + deferredScroll.offset)
              : 0;
        } else if (content) {
          content.scrollTop = Math.max(0, deferredScroll.offset);
        }
      }
      if (blocked) return;
      if (
        transition?.focusWasInside &&
        (!previousFocus?.isConnected || !inspector.contains(previousFocus))
      ) {
        headingRef.current?.focus({ preventScroll: true });
      } else if (
        previousFocus?.isConnected &&
        inspector.contains(previousFocus)
      ) {
        previousFocus.focus({ preventScroll: true });
      } else if (transition !== null && !transition.focusWasInside) {
        if (mode === "sheet")
          headingRef.current?.focus({ preventScroll: true });
      } else if (
        mode === "sheet" &&
        !inspector.contains(document.activeElement)
      ) {
        headingRef.current?.focus({ preventScroll: true });
      }
    };
    let foregroundWasOpen = hasForegroundModal(inspector);
    const observer = new MutationObserver(() => {
      const foregroundIsOpen = hasForegroundModal(inspector);
      if (foregroundIsOpen === foregroundWasOpen) return;
      foregroundWasOpen = foregroundIsOpen;
      applyMode();
    });
    observer.observe(inspector.ownerDocument.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["open"],
    });
    applyMode();
    return () => {
      observer.disconnect();
    };
  }, [headingRef, inspectorRef, mode]);

  return mode;
}

/** A responsive inspector with initial focus, Escape close, and exact focus return. */
export function GraphInspector({
  activationKey,
  title,
  eyebrow,
  icon,
  actions,
  onClose,
  onCancel,
  closeLabel = "Close inspector",
  closeDisabled = false,
  returnFocusRef: suppliedReturnFocusRef,
  tone = "neutral",
  children,
  className,
  tabIndex,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: GraphInspectorProps) {
  const titleId = useId();
  const inspectorRef = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const mode = useGraphInspectorMode(inspectorRef, headingRef);
  const focusStateRef = useRef<{
    capturedTarget: GraphControlElement | null;
    latestSuppliedTarget: GraphControlElement | null;
    generation: number;
  }>({ capturedTarget: null, latestSuppliedTarget: null, generation: 0 });

  useLayoutEffect(() => {
    const focusState = focusStateRef.current;
    const target = suppliedReturnFocusRef?.current;
    if (!target?.isConnected) return;
    const previousTarget = focusState.latestSuppliedTarget;
    focusState.latestSuppliedTarget = target;
    const inspector = inspectorRef.current;
    if (
      previousTarget === null ||
      previousTarget === target ||
      !inspector ||
      inspector.contains(document.activeElement)
    )
      return;
    focusState.capturedTarget = target;
    focusInspector(inspector, headingRef.current);
  });

  useLayoutEffect(() => {
    const inspector = inspectorRef.current;
    if (!inspector) return;
    const focusState = focusStateRef.current;
    focusState.generation += 1;
    const focusGeneration = focusState.generation;
    const hostReturnFocusRef = suppliedReturnFocusRef;
    const suppliedReturnFocus = suppliedReturnFocusRef?.current;
    if (suppliedReturnFocus?.isConnected) {
      focusState.capturedTarget = suppliedReturnFocus;
    } else {
      const active = document.activeElement;
      if (
        isGraphControlElement(active) &&
        active !== document.body &&
        active !== document.documentElement &&
        !inspector.contains(active)
      ) {
        focusState.capturedTarget = active;
      }
    }
    focusInspector(inspector, headingRef.current);
    return () => {
      const requestedReturnTarget =
        hostReturnFocusRef?.current ??
        focusState.latestSuppliedTarget ??
        focusState.capturedTarget;
      const fallback = findInspectorFocusFallback(inspector);
      // A request can be denied or await confirmation. Restore only after removal.
      // Effect changes and Strict Mode cleanup keep the same connected inspector.
      queueMicrotask(() => {
        if (
          !inspector.isConnected &&
          focusState.generation === focusGeneration
        ) {
          restoreInspectorFocus(
            requestedReturnTarget?.isConnected
              ? requestedReturnTarget
              : fallback,
          );
        }
      });
    };
  }, [activationKey, suppliedReturnFocusRef]);

  function closeInspector() {
    if (closeDisabled) return;
    onClose();
  }

  const handleInspectorKeyboardRef = useRef<
    (event: globalThis.KeyboardEvent) => void
  >(() => undefined);

  useLayoutEffect(() => {
    handleInspectorKeyboardRef.current = (event: globalThis.KeyboardEvent) => {
      const inspector = inspectorRef.current;
      if (
        !inspector ||
        event.defaultPrevented ||
        !(event.target instanceof Node) ||
        !inspector.contains(event.target) ||
        hasForegroundModal(inspector)
      )
        return;
      if (event.key === "Tab" && isModalDialog(inspector)) {
        const focusTargets = [
          ...inspector.querySelectorAll<HTMLElement>(
            "button:not(:disabled), input:not(:disabled):not([type='hidden']), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex='-1'])",
          ),
        ].filter(
          (element) =>
            element !== inspector &&
            element.getAttribute("aria-hidden") !== "true" &&
            element.getClientRects().length > 0,
        );
        const first = focusTargets.at(0) ?? headingRef.current;
        const last = focusTargets.at(-1) ?? headingRef.current;
        const active = document.activeElement;
        const target = event.shiftKey
          ? active === headingRef.current ||
            active === first ||
            !inspector.contains(active)
            ? last
            : null
          : active === last || !inspector.contains(active)
            ? first
            : null;
        if (!target) return;
        event.preventDefault();
        target.focus({ preventScroll: true });
        return;
      }
      if (
        event.key !== "Escape" ||
        (!closeDisabled && isModalDialog(inspector))
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      closeInspector();
    };
  });

  useLayoutEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      handleInspectorKeyboardRef.current(event);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <dialog
      {...props}
      aria-label={ariaLabel}
      aria-labelledby={
        ariaLabel === undefined ? (ariaLabelledBy ?? titleId) : undefined
      }
      className={classes("od-graph-inspector", className)}
      data-mode={mode}
      data-tone={tone}
      open
      onCancel={(event) => {
        onCancel?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        closeInspector();
      }}
      ref={inspectorRef}
      tabIndex={tabIndex ?? -1}
    >
      <div className="od-graph-inspector-body">
        <header className="od-graph-inspector-header">
          {icon ? (
            <span className="od-graph-inspector-icon">{icon}</span>
          ) : null}
          <div className="od-graph-inspector-heading">
            {eyebrow ? (
              <span className="od-graph-inspector-eyebrow">{eyebrow}</span>
            ) : null}
            <h2 id={titleId} ref={headingRef} tabIndex={-1}>
              {title}
            </h2>
          </div>
          <span className="od-graph-inspector-close-slot">
            <button
              aria-label={closeLabel}
              className="od-graph-inspector-close"
              data-graph-inspector-close="true"
              disabled={closeDisabled}
              onClick={closeInspector}
              type="button"
            >
              <span aria-hidden="true">×</span>
            </button>
          </span>
        </header>
        <div className="od-graph-inspector-content">{children}</div>
      </div>
      {actions ? (
        <footer className="od-graph-inspector-actions">{actions}</footer>
      ) : null}
    </dialog>
  );
}
