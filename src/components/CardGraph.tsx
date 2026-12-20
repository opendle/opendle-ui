import {
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

import {
  CARD_GRAPH_DEFAULT_WIDTH,
  cardGraphEdgeGeometry,
  estimateCardGraphMetrics,
  layoutCardGraph,
  type CardGraphLayoutMode,
  type CardGraphMeasuredMetrics,
} from "../CardGraphLayout.js";
import {
  fitGraphViewport,
  zoomGraphViewportAtPoint,
  type GraphPoint,
  type GraphSize,
  type GraphViewportLimits,
  type GraphViewportValue,
} from "../GraphLayout.js";
import {
  GraphEdge,
  GraphEdges,
  GraphEmptyState,
  GraphToolbar,
  GraphViewport,
  GraphViewportControls,
  GraphWorkspace,
  type GraphNodeTone,
  type GraphViewportChangeReason,
} from "./GraphWorkspace.js";
import { Icon } from "./Icon.js";

export interface CardGraphSubItem {
  readonly id: string;
  readonly title: string;
  readonly href?: string;
  readonly meta?: string;
  readonly depth?: number;
  readonly searchText?: readonly string[];
}

export interface CardGraphNode {
  readonly id: string;
  readonly title: string;
  readonly href?: string;
  readonly subtitle?: string;
  readonly badge?: ReactNode;
  readonly thumbnailUrl?: string;
  readonly thumbnailAlt?: string;
  readonly media?: ReactNode;
  readonly tone?: GraphNodeTone;
  readonly items?: readonly CardGraphSubItem[];
  readonly searchText?: readonly string[];
}

export interface CardGraphEdge {
  readonly id: string;
  readonly sourceNodeId: string;
  readonly sourceItemId?: string;
  readonly targetNodeId: string;
  readonly targetItemId?: string;
  readonly label?: string;
  readonly accessibleLabel?: string;
  readonly directed?: boolean;
  readonly dashed?: boolean;
  readonly tone?: GraphNodeTone;
  readonly searchText?: readonly string[];
}

export type CardGraphSelection =
  | { readonly kind: "node"; readonly nodeId: string }
  | { readonly kind: "item"; readonly nodeId: string; readonly itemId: string }
  | { readonly kind: "edge"; readonly edgeId: string };

export interface CardGraphLinkTarget {
  readonly nodeId: string;
  readonly itemId?: string;
  readonly href: string;
}

export interface CardGraphProps {
  readonly "aria-label": string;
  readonly nodes: readonly CardGraphNode[];
  readonly edges: readonly CardGraphEdge[];
  readonly cardWidth?: number;
  readonly layout?: CardGraphLayoutMode;
  readonly fullPage?: boolean;
  readonly emptyTitle?: ReactNode;
  readonly emptyDescription?: ReactNode;
  readonly searchLabel?: string;
  readonly initialSelection?: CardGraphSelection | null;
  readonly selection?: CardGraphSelection | null;
  readonly onSelectionChange?: (selection: CardGraphSelection | null) => void;
  readonly onLinkClick?: (
    event: MouseEvent<HTMLAnchorElement>,
    target: CardGraphLinkTarget,
  ) => void;
  readonly toolbarLeading?: ReactNode;
  readonly toolbarActions?: ReactNode;
  readonly inspector?: ReactNode;
  readonly className?: string;
}

interface CardDragState {
  readonly nodeId: string;
  readonly itemId: string | undefined;
  readonly pointerId: number;
  readonly startClientX: number;
  readonly startClientY: number;
  readonly startPos: GraphPoint;
  moved: boolean;
}

interface CanvasState {
  readonly viewport: GraphViewportValue;
  readonly userAdjusted: boolean;
  readonly animate: boolean;
  readonly stageSize: GraphSize | null;
  readonly toolbarOffset: number;
  readonly dragOverrides: Readonly<Record<string, GraphPoint>>;
  readonly draggingNodeId: string | null;
  readonly measuredMetrics: Readonly<Record<string, CardGraphMeasuredMetrics>>;
}

type CanvasAction =
  | {
      readonly type: "setViewport";
      readonly viewport: GraphViewportValue;
      readonly userAdjusted: boolean;
      readonly animate: boolean;
    }
  | {
      readonly type: "dragMove";
      readonly nodeId: string;
      readonly pos: GraphPoint;
    }
  | { readonly type: "dragEnd" }
  | { readonly type: "resetLayout" }
  | {
      readonly type: "syncObserved";
      readonly stageSize?: GraphSize;
      readonly toolbarOffset?: number;
      readonly measuredMetrics?: Readonly<
        Record<string, CardGraphMeasuredMetrics>
      >;
    };

const VIEWPORT_LIMITS: GraphViewportLimits = {
  minZoom: 0.05,
  maxZoom: 2.5,
};

const DEFAULT_TOOLBAR_OFFSET = 64;
/** Room kept free under a fitted graph for the zoom dock. */
const DOCK_RESERVE = 56;
const ZOOM_BUTTON_FACTOR = 1.25;
const STAGE_RESIZE_THRESHOLD_PX = 24;

const DRAG_THRESHOLD_PX = 4;
const EMPTY_GRAPH_ICON = <Icon name="link" size={24} />;
const SEARCH_ICON = <Icon aria-hidden="true" name="search" size={15} />;
const CLEAR_ICON = <Icon aria-hidden="true" name="close" size={13} />;
const INSPECT_ICON = <Icon aria-hidden="true" name="eye" size={13} />;

function classes(...values: readonly (string | false | undefined)[]): string {
  return values.filter(Boolean).join(" ");
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return target.closest("a, button, input, select, textarea, label") !== null;
}

function containsTerm(haystack: string, needle: string): boolean {
  return haystack.includes(needle);
}

function nodeSearchBlob(node: CardGraphNode): string {
  const parts: string[] = [node.title];
  if (node.subtitle) parts.push(node.subtitle);
  if (node.searchText) parts.push(...node.searchText);
  if (node.items) {
    for (const item of node.items) {
      parts.push(item.title);
      if (item.meta) parts.push(item.meta);
      if (item.searchText) parts.push(...item.searchText);
    }
  }
  return parts.join(" ").toLowerCase();
}

function itemSearchBlob(item: CardGraphSubItem): string {
  const parts: string[] = [item.title];
  if (item.meta) parts.push(item.meta);
  if (item.searchText) parts.push(...item.searchText);
  return parts.join(" ").toLowerCase();
}

function edgeMatchesSelection(
  edge: CardGraphEdge,
  selection: CardGraphSelection,
): boolean {
  if (selection.kind === "edge") {
    return edge.id === selection.edgeId;
  }
  if (selection.kind === "node") {
    return (
      edge.sourceNodeId === selection.nodeId ||
      edge.targetNodeId === selection.nodeId
    );
  }
  return (
    (edge.sourceNodeId === selection.nodeId &&
      edge.sourceItemId === selection.itemId) ||
    (edge.targetNodeId === selection.nodeId &&
      edge.targetItemId === selection.itemId)
  );
}

function measureCardElement(
  element: HTMLElement,
  fallback: CardGraphMeasuredMetrics,
): CardGraphMeasuredMetrics {
  const height = element.offsetHeight;
  if (height <= 0) return fallback;
  const headerEl = element.querySelector<HTMLElement>(
    "[data-card-graph-header]",
  );
  const headerAnchorY = headerEl
    ? Math.round(headerEl.offsetTop + headerEl.offsetHeight / 2)
    : fallback.headerAnchorY;
  const itemAnchorY: Record<string, number> = { ...fallback.itemAnchorY };
  const rows = element.querySelectorAll<HTMLElement>("[data-card-graph-item]");
  for (const row of rows) {
    const itemId = row.dataset.cardGraphItem;
    if (itemId && row.offsetHeight > 0) {
      itemAnchorY[itemId] = Math.round(row.offsetTop + row.offsetHeight / 2);
    }
  }
  return { height, headerAnchorY, itemAnchorY };
}

function metricsEqual(
  a: CardGraphMeasuredMetrics | undefined,
  b: CardGraphMeasuredMetrics,
): boolean {
  if (
    !a?.height ||
    a.height !== b.height ||
    a.headerAnchorY !== b.headerAnchorY
  ) {
    return false;
  }
  const aKeys = Object.keys(a.itemAnchorY);
  const bKeys = Object.keys(b.itemAnchorY);
  if (aKeys.length !== bKeys.length) return false;
  for (const key of bKeys) {
    if (a.itemAnchorY[key] !== b.itemAnchorY[key]) return false;
  }
  return true;
}

function canvasReducer(state: CanvasState, action: CanvasAction): CanvasState {
  switch (action.type) {
    case "setViewport":
      return {
        ...state,
        viewport: action.viewport,
        userAdjusted: action.userAdjusted,
        animate: action.animate,
      };
    case "dragMove":
      return {
        ...state,
        animate: false,
        draggingNodeId: action.nodeId,
        dragOverrides: {
          ...state.dragOverrides,
          [action.nodeId]: action.pos,
        },
      };
    case "dragEnd":
      return state.draggingNodeId === null
        ? state
        : { ...state, draggingNodeId: null };
    case "resetLayout":
      return {
        ...state,
        dragOverrides: {},
        draggingNodeId: null,
        userAdjusted: false,
        animate: true,
      };
    case "syncObserved": {
      const nextStageSize = action.stageSize ?? state.stageSize;
      const nextToolbarOffset = action.toolbarOffset ?? state.toolbarOffset;
      const nextMetrics = action.measuredMetrics ?? state.measuredMetrics;
      if (
        nextStageSize === state.stageSize &&
        nextToolbarOffset === state.toolbarOffset &&
        nextMetrics === state.measuredMetrics
      ) {
        return state;
      }
      return {
        ...state,
        stageSize: nextStageSize,
        toolbarOffset: nextToolbarOffset,
        measuredMetrics: nextMetrics,
      };
    }
  }
}

function computeFitViewport(
  size: GraphSize,
  bounds: { x: number; y: number; width: number; height: number },
  toolbarTopOffset = DEFAULT_TOOLBAR_OFFSET,
): GraphViewportValue {
  if (size.width <= 0 || size.height <= 0) {
    return { x: 24, y: toolbarTopOffset, zoom: 1 };
  }
  const usableHeight = Math.max(
    160,
    size.height - toolbarTopOffset - DOCK_RESERVE,
  );
  const fitted = fitGraphViewport(
    bounds,
    { width: size.width, height: usableHeight },
    { padding: 24, minZoom: VIEWPORT_LIMITS.minZoom ?? 0.05, maxZoom: 1 },
  );
  return {
    x: fitted.x,
    y: fitted.y + toolbarTopOffset,
    zoom: fitted.zoom,
  };
}

interface CardGraphCardProps {
  readonly node: CardGraphNode;
  readonly position: GraphPoint;
  readonly cardWidth: number;
  readonly activeSelection: CardGraphSelection | null;
  readonly isDragging: boolean;
  readonly isDimmed: boolean;
  readonly connectedItemKeys: ReadonlySet<string>;
  readonly matchedItems: ReadonlySet<string> | null;
  readonly onRegisterElement: (
    nodeId: string,
    element: HTMLElement | null,
  ) => void;
  readonly onPointerDown: (
    event: PointerEvent<HTMLElement>,
    nodeId: string,
  ) => void;
  readonly onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerEnd: (
    event: PointerEvent<HTMLElement>,
    cancelled: boolean,
  ) => void;
  readonly onSelect: (selection: CardGraphSelection | null) => void;
  readonly onLinkClick?: (
    event: MouseEvent<HTMLAnchorElement>,
    target: CardGraphLinkTarget,
  ) => void;
}

function CardGraphCard({
  node,
  position,
  cardWidth,
  activeSelection,
  isDragging,
  isDimmed,
  connectedItemKeys,
  matchedItems,
  onRegisterElement,
  onPointerDown,
  onPointerMove,
  onPointerEnd,
  onSelect,
  onLinkClick,
}: CardGraphCardProps) {
  const isSelected =
    activeSelection?.kind === "node" && activeSelection.nodeId === node.id;

  return (
    <article
      aria-label={node.title}
      className="od-card-graph-card"
      data-dimmed={isDimmed ? "true" : "false"}
      data-dragging={isDragging ? "true" : "false"}
      data-node-id={node.id}
      data-selected={isSelected ? "true" : "false"}
      data-tone={node.tone ?? "neutral"}
      onLostPointerCapture={(event) => {
        onPointerEnd(event, true);
      }}
      onPointerCancel={(event) => {
        onPointerEnd(event, true);
      }}
      onPointerDown={(event) => {
        onPointerDown(event, node.id);
      }}
      onPointerMove={onPointerMove}
      onPointerUp={(event) => {
        onPointerEnd(event, false);
      }}
      ref={(element) => {
        onRegisterElement(node.id, element);
      }}
      style={{
        width: `${String(cardWidth)}px`,
        transform: `translate(${String(position.x)}px, ${String(position.y)}px)`,
      }}
    >
      {node.thumbnailUrl ? (
        <div className="od-card-graph-thumb">
          <img
            alt={node.thumbnailAlt ?? ""}
            draggable={false}
            loading="lazy"
            src={node.thumbnailUrl}
          />
        </div>
      ) : node.media ? (
        <div className="od-card-graph-thumb">{node.media}</div>
      ) : null}

      <div className="od-card-graph-header" data-card-graph-header="">
        <div className="od-card-graph-title-row">
          {node.href ? (
            <a
              className="od-card-graph-title-link"
              href={node.href}
              onClick={(event) => {
                event.stopPropagation();
                onLinkClick?.(event, {
                  nodeId: node.id,
                  href: node.href ?? "",
                });
              }}
            >
              {node.title}
            </a>
          ) : (
            <span className="od-card-graph-title">{node.title}</span>
          )}
          <button
            aria-label={`Inspect ${node.title}`}
            aria-pressed={isSelected}
            className="od-card-graph-inspect-btn"
            onClick={(event) => {
              event.stopPropagation();
              onSelect(isSelected ? null : { kind: "node", nodeId: node.id });
            }}
            title={`Inspect ${node.title}`}
            type="button"
          >
            {INSPECT_ICON}
          </button>
        </div>
        {node.subtitle || node.badge ? (
          <div className="od-card-graph-meta-row">
            {node.subtitle ? (
              <span className="od-card-graph-subtitle">{node.subtitle}</span>
            ) : null}
            {node.badge ? (
              <span className="od-card-graph-badge">{node.badge}</span>
            ) : null}
          </div>
        ) : null}
      </div>

      {node.items?.length ? (
        <ul
          aria-label={`${node.title} sub-items`}
          className="od-card-graph-items"
        >
          {node.items.map((item) => {
            const itemKey = `${node.id}::${item.id}`;
            const isItemSelected =
              activeSelection?.kind === "item" &&
              activeSelection.nodeId === node.id &&
              activeSelection.itemId === item.id;
            const hasLink = connectedItemKeys.has(itemKey);
            const isSearchHit = matchedItems?.has(itemKey) ?? false;
            return (
              <li
                className="od-card-graph-item"
                data-card-graph-item={item.id}
                data-connected={hasLink ? "true" : "false"}
                data-depth={String(Math.min(item.depth ?? 0, 3))}
                data-search-hit={isSearchHit ? "true" : "false"}
                data-selected={isItemSelected ? "true" : "false"}
                key={item.id}
              >
                <span aria-hidden="true" className="od-card-graph-item-dot" />
                {item.href ? (
                  <a
                    className="od-card-graph-item-link"
                    href={item.href}
                    onClick={(event) => {
                      event.stopPropagation();
                      onLinkClick?.(event, {
                        nodeId: node.id,
                        itemId: item.id,
                        href: item.href ?? "",
                      });
                    }}
                  >
                    {item.title}
                  </a>
                ) : (
                  <span className="od-card-graph-item-title">{item.title}</span>
                )}
                {item.meta ? (
                  <span className="od-card-graph-item-meta">{item.meta}</span>
                ) : null}
                <button
                  aria-label={`Inspect ${item.title}`}
                  aria-pressed={isItemSelected}
                  className="od-card-graph-item-select"
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelect(
                      isItemSelected
                        ? null
                        : {
                            kind: "item",
                            nodeId: node.id,
                            itemId: item.id,
                          },
                    );
                  }}
                  title={`Highlight links for ${item.title}`}
                  type="button"
                >
                  ·
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </article>
  );
}

function computeContentBounds(
  nodes: readonly CardGraphNode[],
  edges: readonly CardGraphEdge[],
  positions: Readonly<Record<string, GraphPoint>>,
  metricsByNode: Readonly<Record<string, CardGraphMeasuredMetrics>>,
  cardWidth: number,
) {
  if (nodes.length === 0) {
    return { x: 0, y: 0, width: 640, height: 400 };
  }
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  const selfLoopNodes = new Set<string>();
  for (const edge of edges) {
    if (edge.sourceNodeId === edge.targetNodeId) {
      selfLoopNodes.add(edge.sourceNodeId);
    }
  }
  for (const node of nodes) {
    const pos = positions[node.id] ?? { x: 0, y: 0 };
    const height = metricsByNode[node.id]?.height ?? 160;
    const extraRight = selfLoopNodes.has(node.id) ? 84 : 0;
    minX = Math.min(minX, pos.x);
    minY = Math.min(minY, pos.y);
    maxX = Math.max(maxX, pos.x + cardWidth + extraRight);
    maxY = Math.max(maxY, pos.y + height);
  }
  return {
    x: minX,
    y: minY,
    width: Math.max(cardWidth, maxX - minX),
    height: Math.max(120, maxY - minY),
  };
}

function computeSearchMatches(
  nodes: readonly CardGraphNode[],
  edges: readonly CardGraphEdge[],
  normalizedQuery: string,
) {
  if (!normalizedQuery) return null;
  const matchedNodes = new Set<string>();
  const matchedItems = new Set<string>();
  for (const node of nodes) {
    if (containsTerm(nodeSearchBlob(node), normalizedQuery)) {
      matchedNodes.add(node.id);
    }
    if (node.items) {
      for (const item of node.items) {
        if (containsTerm(itemSearchBlob(item), normalizedQuery)) {
          matchedNodes.add(node.id);
          matchedItems.add(`${node.id}::${item.id}`);
        }
      }
    }
  }
  for (const edge of edges) {
    const labelBlob = [edge.label ?? "", ...(edge.searchText ?? [])]
      .join(" ")
      .toLowerCase();
    if (containsTerm(labelBlob, normalizedQuery)) {
      matchedNodes.add(edge.sourceNodeId);
      matchedNodes.add(edge.targetNodeId);
    }
  }
  return { matchedNodes, matchedItems };
}

function computeRenderedEdges(
  edges: readonly CardGraphEdge[],
  positions: Readonly<Record<string, GraphPoint>>,
  metricsByNode: Readonly<Record<string, CardGraphMeasuredMetrics>>,
  cardWidth: number,
) {
  const groups = new Map<string, CardGraphEdge[]>();
  for (const edge of edges) {
    const key =
      edge.sourceNodeId === edge.targetNodeId
        ? `self:${edge.sourceNodeId}`
        : edge.sourceNodeId < edge.targetNodeId
          ? `${edge.sourceNodeId}::${edge.targetNodeId}`
          : `${edge.targetNodeId}::${edge.sourceNodeId}`;
    const list = groups.get(key) ?? [];
    list.push(edge);
    groups.set(key, list);
  }
  const items: {
    readonly edge: CardGraphEdge;
    readonly path: string;
    readonly labelX: number;
    readonly labelY: number;
    readonly selfLoop: boolean;
  }[] = [];
  for (const group of groups.values()) {
    for (let index = 0; index < group.length; index += 1) {
      const edge = group[index];
      if (!edge) continue;
      const geometry = cardGraphEdgeGeometry(
        edge,
        positions,
        metricsByNode,
        cardWidth,
        index,
        group.length,
      );
      if (!geometry) continue;
      items.push({ edge, ...geometry });
    }
  }
  return items;
}

interface CardGraphToolbarBarProps {
  readonly searchInputId: string;
  readonly searchLabel: string;
  readonly searchQuery: string;
  readonly onSearchChange: (value: string) => void;
  readonly toolbarLeading?: ReactNode;
  readonly toolbarActions?: ReactNode;
}

function CardGraphToolbarBar({
  searchInputId,
  searchLabel,
  searchQuery,
  onSearchChange,
  toolbarLeading,
  toolbarActions,
}: CardGraphToolbarBarProps) {
  const leadingContent = useMemo(
    () => (
      <div className="od-card-graph-toolbar-main">
        {toolbarLeading}
        <search className="od-card-graph-search">
          <label className="od-visually-hidden" htmlFor={searchInputId}>
            {searchLabel}
          </label>
          {SEARCH_ICON}
          <input
            aria-label={searchLabel}
            autoComplete="off"
            id={searchInputId}
            onChange={(event) => {
              onSearchChange(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape" && searchQuery) {
                event.preventDefault();
                onSearchChange("");
              }
            }}
            placeholder={searchLabel}
            spellCheck={false}
            type="text"
            value={searchQuery}
          />
          {searchQuery ? (
            <button
              aria-label="Clear filter"
              className="od-card-graph-search-clear"
              onClick={() => {
                onSearchChange("");
              }}
              type="button"
            >
              {CLEAR_ICON}
            </button>
          ) : null}
        </search>
      </div>
    ),
    [searchInputId, searchLabel, searchQuery, onSearchChange, toolbarLeading],
  );
  return (
    <GraphToolbar
      actions={toolbarActions}
      className="od-card-graph-toolbar"
      leading={leadingContent}
    />
  );
}

function useCardGraphCanvas(
  nodes: readonly CardGraphNode[],
  edges: readonly CardGraphEdge[],
  cardWidth: number,
  layout: CardGraphLayoutMode,
  setSelection: (next: CardGraphSelection | null) => void,
) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardElementsRef = useRef<Map<string, HTMLElement>>(new Map());
  const dragRef = useRef<CardDragState | null>(null);

  const [canvasState, dispatch] = useReducer(canvasReducer, {
    viewport: { x: 24, y: DEFAULT_TOOLBAR_OFFSET, zoom: 1 },
    userAdjusted: false,
    animate: false,
    stageSize: null,
    toolbarOffset: DEFAULT_TOOLBAR_OFFSET,
    dragOverrides: {},
    draggingNodeId: null,
    measuredMetrics: {},
  });

  const layoutViewport = useMemo<GraphSize | undefined>(() => {
    const size = canvasState.stageSize;
    if (!size || size.width <= 0 || size.height <= 0) return undefined;
    return {
      width: Math.max(240, size.width - 48),
      height: Math.max(160, size.height - canvasState.toolbarOffset - 32),
    };
  }, [canvasState.stageSize, canvasState.toolbarOffset]);

  const baseLayout = useMemo(() => {
    const layoutNodes = nodes.map((node) => ({
      id: node.id,
      hasMedia: Boolean(node.thumbnailUrl ?? node.media),
      hasSubtitle: Boolean(node.subtitle),
      ...(node.items ? { items: node.items } : {}),
    }));
    return layoutCardGraph(layoutNodes, edges, {
      cardWidth,
      layout,
      ...(layoutViewport ? { viewport: layoutViewport } : {}),
    });
  }, [nodes, edges, cardWidth, layout, layoutViewport]);

  const positions = useMemo(() => {
    const merged: Record<string, GraphPoint> = {};
    for (const node of nodes) {
      merged[node.id] = canvasState.dragOverrides[node.id] ??
        baseLayout.positions[node.id] ?? { x: 80, y: 80 };
    }
    return merged;
  }, [nodes, baseLayout.positions, canvasState.dragOverrides]);

  const metricsByNode = useMemo(() => {
    const map: Record<string, CardGraphMeasuredMetrics> = {};
    for (const node of nodes) {
      const estimated = estimateCardGraphMetrics(
        {
          id: node.id,
          hasMedia: Boolean(node.thumbnailUrl ?? node.media),
          hasSubtitle: Boolean(node.subtitle),
          ...(node.items ? { items: node.items } : {}),
        },
        cardWidth,
      );
      map[node.id] = canvasState.measuredMetrics[node.id] ?? estimated;
    }
    return map;
  }, [nodes, cardWidth, canvasState.measuredMetrics]);

  const contentBounds = useMemo(
    () =>
      computeContentBounds(nodes, edges, positions, metricsByNode, cardWidth),
    [nodes, edges, positions, metricsByNode, cardWidth],
  );

  const effectiveViewport = useMemo(() => {
    if (!canvasState.userAdjusted && canvasState.stageSize !== null) {
      return computeFitViewport(
        canvasState.stageSize,
        contentBounds,
        canvasState.toolbarOffset,
      );
    }
    return canvasState.viewport;
  }, [
    canvasState.userAdjusted,
    canvasState.stageSize,
    canvasState.toolbarOffset,
    canvasState.viewport,
    contentBounds,
  ]);

  const canvasSize = useMemo(
    () => ({
      width: Math.ceil(
        Math.max(baseLayout.width, contentBounds.x + contentBounds.width + 160),
      ),
      height: Math.ceil(
        Math.max(
          baseLayout.height,
          contentBounds.y + contentBounds.height + 160,
        ),
      ),
    }),
    [baseLayout.width, baseLayout.height, contentBounds],
  );

  const observedRef = useRef({
    stageSize: canvasState.stageSize,
    toolbarOffset: canvasState.toolbarOffset,
    measuredMetrics: canvasState.measuredMetrics,
  });
  useLayoutEffect(() => {
    observedRef.current = {
      stageSize: canvasState.stageSize,
      toolbarOffset: canvasState.toolbarOffset,
      measuredMetrics: canvasState.measuredMetrics,
    };
  }, [
    canvasState.stageSize,
    canvasState.toolbarOffset,
    canvasState.measuredMetrics,
  ]);

  useLayoutEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const workspaceEl = stageEl.closest(".od-graph-workspace");
    const toolbarEl =
      workspaceEl?.querySelector<HTMLElement>(".od-graph-toolbar") ?? null;

    const handleResize = () => {
      const prev = observedRef.current;
      const measuredW = stageEl.clientWidth;
      const measuredH = stageEl.clientHeight;
      let nextStageSize: GraphSize | undefined;
      if (measuredW > 0 && measuredH > 0) {
        const prevSize = prev.stageSize;
        if (
          prevSize === null ||
          Math.abs(measuredW - prevSize.width) >= STAGE_RESIZE_THRESHOLD_PX ||
          Math.abs(measuredH - prevSize.height) >= STAGE_RESIZE_THRESHOLD_PX
        ) {
          nextStageSize = { width: measuredW, height: measuredH };
        }
      }

      const rawToolbarH = toolbarEl?.offsetHeight ?? 0;
      const computedToolbarOffset =
        rawToolbarH > 0 ? Math.round(rawToolbarH + 22) : DEFAULT_TOOLBAR_OFFSET;
      const nextToolbarOffset =
        Math.abs(computedToolbarOffset - prev.toolbarOffset) >= 8
          ? computedToolbarOffset
          : undefined;

      const prevMetrics = prev.measuredMetrics;
      let metricsChanged = false;
      const nextMetrics: Record<string, CardGraphMeasuredMetrics> = {
        ...prevMetrics,
      };
      for (const node of nodes) {
        const el = cardElementsRef.current.get(node.id);
        if (!el) continue;
        const fallback = estimateCardGraphMetrics(
          {
            id: node.id,
            hasMedia: Boolean(node.thumbnailUrl ?? node.media),
            hasSubtitle: Boolean(node.subtitle),
            ...(node.items ? { items: node.items } : {}),
          },
          cardWidth,
        );
        const measured = measureCardElement(el, fallback);
        if (!metricsEqual(prevMetrics[node.id], measured)) {
          nextMetrics[node.id] = measured;
          metricsChanged = true;
        }
      }
      if (
        nextStageSize !== undefined ||
        nextToolbarOffset !== undefined ||
        metricsChanged
      ) {
        dispatch({
          type: "syncObserved",
          ...(nextStageSize !== undefined ? { stageSize: nextStageSize } : {}),
          ...(nextToolbarOffset !== undefined
            ? { toolbarOffset: nextToolbarOffset }
            : {}),
          ...(metricsChanged ? { measuredMetrics: nextMetrics } : {}),
        });
      }
    };

    // Measure synchronously before the first paint so initial load is viewport-aware.
    handleResize();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(handleResize);
    observer.observe(stageEl);
    if (toolbarEl) observer.observe(toolbarEl);
    for (const el of cardElementsRef.current.values()) {
      observer.observe(el);
    }
    return () => {
      observer.disconnect();
    };
  }, [nodes, cardWidth]);

  const renderedEdges = useMemo(
    () => computeRenderedEdges(edges, positions, metricsByNode, cardWidth),
    [edges, positions, metricsByNode, cardWidth],
  );

  const handleViewportChange = useCallback(
    (next: GraphViewportValue, reason: GraphViewportChangeReason) => {
      dispatch({
        type: "setViewport",
        viewport: next,
        userAdjusted: true,
        animate: reason === "keyboard" || reason === "double-click",
      });
    },
    [],
  );

  const zoomAtStageCenter = useCallback(
    (zoom: number) => {
      const size = canvasState.stageSize ?? { width: 960, height: 600 };
      dispatch({
        type: "setViewport",
        viewport: zoomGraphViewportAtPoint(
          effectiveViewport,
          zoom,
          { x: size.width / 2, y: size.height / 2 },
          VIEWPORT_LIMITS,
        ),
        userAdjusted: true,
        animate: true,
      });
    },
    [canvasState.stageSize, effectiveViewport],
  );

  const handleZoomIn = useCallback(() => {
    zoomAtStageCenter(effectiveViewport.zoom * ZOOM_BUTTON_FACTOR);
  }, [effectiveViewport.zoom, zoomAtStageCenter]);

  const handleZoomOut = useCallback(() => {
    zoomAtStageCenter(effectiveViewport.zoom / ZOOM_BUTTON_FACTOR);
  }, [effectiveViewport.zoom, zoomAtStageCenter]);

  const handleZoomReset = useCallback(() => {
    zoomAtStageCenter(1);
  }, [zoomAtStageCenter]);

  const handleFitView = useCallback(() => {
    const size = canvasState.stageSize ?? { width: 960, height: 600 };
    dispatch({
      type: "setViewport",
      viewport: computeFitViewport(
        size,
        contentBounds,
        canvasState.toolbarOffset,
      ),
      userAdjusted: true,
      animate: true,
    });
  }, [canvasState.stageSize, canvasState.toolbarOffset, contentBounds]);

  const handleAutoLayout = useCallback(() => {
    dispatch({ type: "resetLayout" });
  }, []);

  const registerCardElement = useCallback(
    (nodeId: string, element: HTMLElement | null) => {
      if (element) {
        cardElementsRef.current.set(nodeId, element);
      } else {
        cardElementsRef.current.delete(nodeId);
      }
    },
    [],
  );

  const handleCardPointerDown = useCallback(
    (event: PointerEvent<HTMLElement>, nodeId: string) => {
      if (event.button !== 0 || isInteractiveTarget(event.target)) return;
      const startPos = positions[nodeId] ?? { x: 0, y: 0 };
      const itemRow =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>("[data-card-graph-item]")
          : null;
      event.stopPropagation();
      event.currentTarget.setPointerCapture(event.pointerId);
      dragRef.current = {
        nodeId,
        itemId: itemRow?.dataset.cardGraphItem,
        pointerId: event.pointerId,
        startClientX: event.clientX,
        startClientY: event.clientY,
        startPos,
        moved: false,
      };
    },
    [positions],
  );

  const handleCardPointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      const drag = dragRef.current;
      if (drag?.pointerId !== event.pointerId) return;
      const dx = event.clientX - drag.startClientX;
      const dy = event.clientY - drag.startClientY;
      if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
      drag.moved = true;
      event.preventDefault();
      event.stopPropagation();
      dispatch({
        type: "dragMove",
        nodeId: drag.nodeId,
        pos: {
          x: Math.round(drag.startPos.x + dx / effectiveViewport.zoom),
          y: Math.round(drag.startPos.y + dy / effectiveViewport.zoom),
        },
      });
    },
    [effectiveViewport.zoom],
  );

  const handleCardPointerEnd = useCallback(
    (event: PointerEvent<HTMLElement>, cancelled: boolean) => {
      const drag = dragRef.current;
      if (drag?.pointerId !== event.pointerId) return;
      dragRef.current = null;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      dispatch({ type: "dragEnd" });
      if (!cancelled && !drag.moved) {
        setSelection(
          drag.itemId
            ? { kind: "item", nodeId: drag.nodeId, itemId: drag.itemId }
            : { kind: "node", nodeId: drag.nodeId },
        );
      }
    },
    [setSelection],
  );

  return {
    stageRef,
    viewport: effectiveViewport,
    animateViewport: canvasState.animate,
    draggingNodeId: canvasState.draggingNodeId,
    canvasSize,
    positions,
    renderedEdges,
    handleViewportChange,
    handleZoomIn,
    handleZoomOut,
    handleZoomReset,
    handleFitView,
    handleAutoLayout,
    registerCardElement,
    handleCardPointerDown,
    handleCardPointerMove,
    handleCardPointerEnd,
  };
}

/** A reusable pannable, zoomable, draggable 2D graph of rich cards with nested sub-items and directed links. */
export function CardGraph({
  "aria-label": ariaLabel,
  nodes,
  edges,
  cardWidth = CARD_GRAPH_DEFAULT_WIDTH,
  layout = "force",
  fullPage = false,
  emptyTitle = "No items in graph",
  emptyDescription = "Add items to see them arranged here.",
  searchLabel = "Filter graph",
  initialSelection = null,
  selection: controlledSelection,
  onSelectionChange,
  onLinkClick,
  toolbarLeading,
  toolbarActions,
  inspector,
  className,
}: CardGraphProps) {
  const searchInputId = useId();
  const [uncontrolledSelection, setUncontrolledSelection] =
    useState<CardGraphSelection | null>(initialSelection);
  const [searchQuery, setSearchQuery] = useState("");

  const activeSelection =
    controlledSelection !== undefined
      ? controlledSelection
      : uncontrolledSelection;

  const setSelection = useCallback(
    (next: CardGraphSelection | null) => {
      if (controlledSelection === undefined) {
        setUncontrolledSelection(next);
      }
      onSelectionChange?.(next);
    },
    [controlledSelection, onSelectionChange],
  );

  const {
    stageRef,
    viewport,
    animateViewport,
    draggingNodeId,
    canvasSize,
    positions,
    renderedEdges,
    handleViewportChange,
    handleZoomIn,
    handleZoomOut,
    handleZoomReset,
    handleFitView,
    handleAutoLayout,
    registerCardElement,
    handleCardPointerDown,
    handleCardPointerMove,
    handleCardPointerEnd,
  } = useCardGraphCanvas(nodes, edges, cardWidth, layout, setSelection);

  const searchMatches = useMemo(
    () => computeSearchMatches(nodes, edges, searchQuery.trim().toLowerCase()),
    [nodes, edges, searchQuery],
  );

  const highlighted = useMemo(() => {
    if (!activeSelection) return null;
    const nodeIds = new Set<string>();
    const edgeIds = new Set<string>();
    if (activeSelection.kind === "node" || activeSelection.kind === "item") {
      nodeIds.add(activeSelection.nodeId);
    }
    for (const edge of edges) {
      if (edgeMatchesSelection(edge, activeSelection)) {
        edgeIds.add(edge.id);
        nodeIds.add(edge.sourceNodeId);
        nodeIds.add(edge.targetNodeId);
      }
    }
    return { nodeIds, edgeIds };
  }, [activeSelection, edges]);

  const connectedItemKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const edge of edges) {
      if (edge.sourceItemId) {
        keys.add(`${edge.sourceNodeId}::${edge.sourceItemId}`);
      }
      if (edge.targetItemId) {
        keys.add(`${edge.targetNodeId}::${edge.targetItemId}`);
      }
    }
    return keys;
  }, [edges]);

  const toolbar = useMemo(
    () => (
      <CardGraphToolbarBar
        onSearchChange={setSearchQuery}
        searchInputId={searchInputId}
        searchLabel={searchLabel}
        searchQuery={searchQuery}
        toolbarActions={toolbarActions}
        toolbarLeading={toolbarLeading}
      />
    ),
    [searchInputId, searchLabel, searchQuery, toolbarActions, toolbarLeading],
  );

  return (
    <GraphWorkspace
      aria-label={ariaLabel}
      className={classes("od-card-graph", className)}
      fullPage={fullPage}
      inspector={inspector}
      toolbar={toolbar}
    >
      <div className="od-card-graph-stage" ref={stageRef}>
        {nodes.length === 0 ? (
          <GraphEmptyState
            description={emptyDescription}
            icon={EMPTY_GRAPH_ICON}
            title={emptyTitle}
          />
        ) : (
          <GraphViewport
            aria-label={ariaLabel}
            canvasClassName="od-card-graph-canvas"
            className="od-card-graph-viewport"
            data-animating={animateViewport ? "true" : "false"}
            canvasHeight={canvasSize.height}
            canvasWidth={canvasSize.width}
            doubleClickZoom
            onClick={(event) => {
              if (
                event.target instanceof Element &&
                (event.target.classList.contains("od-graph-viewport") ||
                  event.target.classList.contains("od-graph-canvas"))
              ) {
                setSelection(null);
              }
            }}
            onViewportChange={handleViewportChange}
            viewport={viewport}
            viewportLimits={VIEWPORT_LIMITS}
            wheelBehavior="zoom"
          >
            <GraphEdges height={canvasSize.height} width={canvasSize.width}>
              {renderedEdges.map(({ edge, path, labelX, labelY, selfLoop }) => {
                const isSelected =
                  activeSelection?.kind === "edge" &&
                  activeSelection.edgeId === edge.id;
                const isEmphasized = highlighted?.edgeIds.has(edge.id) ?? false;
                const isDimmedBySelection =
                  highlighted !== null && !highlighted.edgeIds.has(edge.id);
                const isDimmedBySearch =
                  searchMatches !== null &&
                  !searchMatches.matchedNodes.has(edge.sourceNodeId) &&
                  !searchMatches.matchedNodes.has(edge.targetNodeId);
                return (
                  <GraphEdge
                    aria-label={
                      edge.accessibleLabel ??
                      edge.label ??
                      `Link ${edge.sourceNodeId} to ${edge.targetNodeId}`
                    }
                    className="od-card-graph-edge"
                    dashed={edge.dashed ?? false}
                    data-dimmed={
                      isDimmedBySelection || isDimmedBySearch ? "true" : "false"
                    }
                    data-emphasized={isEmphasized ? "true" : "false"}
                    data-self-loop={selfLoop ? "true" : "false"}
                    directed={edge.directed ?? true}
                    key={edge.id}
                    {...(edge.tone !== undefined
                      ? { "data-tone": edge.tone }
                      : {})}
                    {...(edge.label !== undefined ? { label: edge.label } : {})}
                    labelX={labelX}
                    labelY={labelY}
                    onSelect={() => {
                      setSelection({ kind: "edge", edgeId: edge.id });
                    }}
                    path={path}
                    selected={isSelected}
                  />
                );
              })}
            </GraphEdges>

            {nodes.map((node) => {
              const isDimmedBySelection =
                highlighted !== null && !highlighted.nodeIds.has(node.id);
              const isDimmedBySearch =
                searchMatches !== null &&
                !searchMatches.matchedNodes.has(node.id);
              return (
                <CardGraphCard
                  activeSelection={activeSelection}
                  cardWidth={cardWidth}
                  connectedItemKeys={connectedItemKeys}
                  isDimmed={isDimmedBySelection || isDimmedBySearch}
                  isDragging={draggingNodeId === node.id}
                  key={node.id}
                  matchedItems={searchMatches?.matchedItems ?? null}
                  node={node}
                  {...(onLinkClick ? { onLinkClick } : {})}
                  onPointerDown={handleCardPointerDown}
                  onPointerEnd={handleCardPointerEnd}
                  onPointerMove={handleCardPointerMove}
                  onRegisterElement={registerCardElement}
                  onSelect={setSelection}
                  position={positions[node.id] ?? { x: 0, y: 0 }}
                />
              );
            })}
          </GraphViewport>
        )}
        {nodes.length > 0 ? (
          <GraphViewportControls
            className="od-card-graph-dock"
            onAutomaticLayout={handleAutoLayout}
            onFitView={handleFitView}
            onZoomIn={handleZoomIn}
            onZoomOut={handleZoomOut}
            onZoomReset={handleZoomReset}
            variant="compact"
            zoomInDisabled={viewport.zoom >= (VIEWPORT_LIMITS.maxZoom ?? 2.5)}
            zoomLevel={viewport.zoom}
            zoomOutDisabled={viewport.zoom <= (VIEWPORT_LIMITS.minZoom ?? 0.05)}
          />
        ) : null}
      </div>
    </GraphWorkspace>
  );
}
