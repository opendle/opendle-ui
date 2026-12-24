import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useReducer, useRef, useState, } from "react";
import { CARD_GRAPH_DEFAULT_WIDTH, cardGraphEdgeGeometry, estimateCardGraphMetrics, layoutCardGraph, } from "../CardGraphLayout.js";
import { fitGraphViewport, zoomGraphViewportAtPoint, } from "../GraphLayout.js";
import { GraphEdge, GraphEdges, GraphEmptyState, GraphToolbar, GraphViewport, GraphViewportControls, GraphWorkspace, } from "./GraphWorkspace.js";
import { Icon } from "./Icon.js";
const VIEWPORT_LIMITS = {
    minZoom: 0.05,
    maxZoom: 2.5,
};
const DEFAULT_TOOLBAR_OFFSET = 64;
/** Room kept free under a fitted graph for the zoom dock. */
const DOCK_RESERVE = 56;
const ZOOM_BUTTON_FACTOR = 1.25;
const STAGE_RESIZE_THRESHOLD_PX = 24;
const DRAG_THRESHOLD_PX = 4;
/** Cards snap to this step. It is the spacing of the viewport dot grid. */
const GRID_STEP = 24;
const LAYOUT_TWEEN_MS = 320;
const EXPAND_HANDLE_SIZE = 22;
const EXPAND_HANDLE_GAP = 6;
const EMPTY_GRAPH_ICON = _jsx(Icon, { name: "link", size: 24 });
const SEARCH_ICON = _jsx(Icon, { "aria-hidden": "true", name: "search", size: 15 });
const CLEAR_ICON = _jsx(Icon, { "aria-hidden": "true", name: "close", size: 13 });
const INSPECT_ICON = _jsx(Icon, { "aria-hidden": "true", name: "eye", size: 13 });
const EXPAND_ICONS = {
    start: _jsx(Icon, { "aria-hidden": "true", name: "chevron-left", size: 12 }),
    end: _jsx(Icon, { "aria-hidden": "true", name: "chevron-right", size: 12 }),
};
function snapToGrid(point) {
    return {
        x: Math.round(point.x / GRID_STEP) * GRID_STEP,
        y: Math.round(point.y / GRID_STEP) * GRID_STEP,
    };
}
function easeOutCubic(t) {
    return 1 - (1 - t) ** 3;
}
function defaultExpandLabel(node, side, count) {
    const direction = side === "start" ? "incoming" : "outgoing";
    return `Show ${String(count)} hidden ${direction} ${count === 1 ? "link" : "links"} of ${node.title}`;
}
function classes(...values) {
    return values.filter(Boolean).join(" ");
}
function isInteractiveTarget(target) {
    if (!(target instanceof Element))
        return false;
    return target.closest("a, button, input, select, textarea, label") !== null;
}
function containsTerm(haystack, needle) {
    return haystack.includes(needle);
}
function nodeSearchBlob(node) {
    const parts = [node.title];
    if (node.subtitle)
        parts.push(node.subtitle);
    if (node.searchText)
        parts.push(...node.searchText);
    if (node.items) {
        for (const item of node.items) {
            parts.push(item.title);
            if (item.meta)
                parts.push(item.meta);
            if (item.searchText)
                parts.push(...item.searchText);
        }
    }
    return parts.join(" ").toLowerCase();
}
function itemSearchBlob(item) {
    const parts = [item.title];
    if (item.meta)
        parts.push(item.meta);
    if (item.searchText)
        parts.push(...item.searchText);
    return parts.join(" ").toLowerCase();
}
/** The cards of a selection. A selected sub-item selects its card. */
function selectedNodeIds(selection) {
    if (!selection || selection.kind === "edge")
        return [];
    return selection.kind === "nodes" ? selection.nodeIds : [selection.nodeId];
}
function nodeSelection(nodeIds) {
    const [first] = nodeIds;
    if (first === undefined)
        return null;
    return nodeIds.length === 1
        ? { kind: "node", nodeId: first }
        : { kind: "nodes", nodeIds };
}
/** Add the card to the selected cards, or remove it when it is there. */
function toggleNodeSelection(selection, nodeId) {
    const ids = selectedNodeIds(selection);
    return nodeSelection(ids.includes(nodeId) ? ids.filter((id) => id !== nodeId) : [...ids, nodeId]);
}
function hasSelectModifier(event) {
    return event.metaKey || event.ctrlKey;
}
function isGraphBackgroundTarget(target) {
    return (target instanceof Element &&
        (target.classList.contains("od-graph-viewport") ||
            target.classList.contains("od-graph-canvas")));
}
function edgeMatchesSelection(edge, selection) {
    if (selection.kind === "edge") {
        return edge.id === selection.edgeId;
    }
    if (selection.kind === "nodes") {
        return (selection.nodeIds.includes(edge.sourceNodeId) ||
            selection.nodeIds.includes(edge.targetNodeId));
    }
    if (selection.kind === "node") {
        return (edge.sourceNodeId === selection.nodeId ||
            edge.targetNodeId === selection.nodeId);
    }
    return ((edge.sourceNodeId === selection.nodeId &&
        edge.sourceItemId === selection.itemId) ||
        (edge.targetNodeId === selection.nodeId &&
            edge.targetItemId === selection.itemId));
}
function measureCardElement(element, fallback) {
    const height = element.offsetHeight;
    if (height <= 0)
        return fallback;
    const headerEl = element.querySelector("[data-card-graph-header]");
    const headerAnchorY = headerEl
        ? Math.round(headerEl.offsetTop + headerEl.offsetHeight / 2)
        : fallback.headerAnchorY;
    const itemAnchorY = { ...fallback.itemAnchorY };
    const rows = element.querySelectorAll("[data-card-graph-item]");
    for (const row of rows) {
        const itemId = row.dataset.cardGraphItem;
        if (itemId && row.offsetHeight > 0) {
            itemAnchorY[itemId] = Math.round(row.offsetTop + row.offsetHeight / 2);
        }
    }
    return { height, headerAnchorY, itemAnchorY };
}
function metricsEqual(a, b) {
    if (!a?.height ||
        a.height !== b.height ||
        a.headerAnchorY !== b.headerAnchorY) {
        return false;
    }
    const aKeys = Object.keys(a.itemAnchorY);
    const bKeys = Object.keys(b.itemAnchorY);
    if (aKeys.length !== bKeys.length)
        return false;
    for (const key of bKeys) {
        if (a.itemAnchorY[key] !== b.itemAnchorY[key])
            return false;
    }
    return true;
}
function canvasReducer(state, action) {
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
                draggingNodeIds: state.draggingNodeIds.length > 0
                    ? state.draggingNodeIds
                    : Object.keys(action.positions),
                dragOverrides: {
                    ...state.dragOverrides,
                    ...action.positions,
                },
            };
        case "dragEnd":
            return state.draggingNodeIds.length === 0
                ? state
                : { ...state, draggingNodeIds: [] };
        case "resetLayout":
            return {
                ...state,
                dragOverrides: {},
                draggingNodeIds: [],
                userAdjusted: false,
                animate: true,
                layoutGeneration: state.layoutGeneration + 1,
            };
        case "holdViewport":
            return state.userAdjusted
                ? state
                : {
                    ...state,
                    viewport: action.viewport,
                    userAdjusted: true,
                    animate: false,
                };
        case "nodesChanged":
            return {
                ...state,
                nodeKey: action.nodeKey,
                dragOverrides: {},
                draggingNodeIds: [],
                userAdjusted: false,
                animate: true,
                layoutGeneration: state.layoutGeneration + 1,
            };
        case "syncObserved": {
            const nextStageSize = action.stageSize ?? state.stageSize;
            const nextToolbarOffset = action.toolbarOffset ?? state.toolbarOffset;
            const nextMetrics = action.measuredMetrics ?? state.measuredMetrics;
            if (nextStageSize === state.stageSize &&
                nextToolbarOffset === state.toolbarOffset &&
                nextMetrics === state.measuredMetrics) {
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
function computeFitViewport(size, bounds, toolbarTopOffset = DEFAULT_TOOLBAR_OFFSET) {
    if (size.width <= 0 || size.height <= 0) {
        return { x: 24, y: toolbarTopOffset, zoom: 1 };
    }
    const usableHeight = Math.max(160, size.height - toolbarTopOffset - DOCK_RESERVE);
    const fitted = fitGraphViewport(bounds, { width: size.width, height: usableHeight }, { padding: 24, minZoom: VIEWPORT_LIMITS.minZoom ?? 0.05, maxZoom: 1 });
    return {
        x: fitted.x,
        y: fitted.y + toolbarTopOffset,
        zoom: fitted.zoom,
    };
}
function CardGraphCard({ node, position, cardWidth, activeSelection, isSelected, isDragging, isDimmed, connectedItemKeys, matchedItems, onRegisterElement, onPointerDown, onPointerMove, onPointerEnd, onSelect, onDoubleClick, onLinkClick, }) {
    const isOnlySelected = activeSelection?.kind === "node" && activeSelection.nodeId === node.id;
    return (_jsxs("article", { "aria-label": node.title, className: "od-card-graph-card", "data-dimmed": isDimmed ? "true" : "false", "data-dragging": isDragging ? "true" : "false", "data-node-id": node.id, "data-selected": isSelected ? "true" : "false", "data-tone": node.tone ?? "neutral", onDoubleClick: (event) => {
            if (!onDoubleClick || isInteractiveTarget(event.target))
                return;
            event.preventDefault();
            onDoubleClick(node.id);
        }, onLostPointerCapture: (event) => {
            onPointerEnd(event, true);
        }, onPointerCancel: (event) => {
            onPointerEnd(event, true);
        }, onPointerDown: (event) => {
            onPointerDown(event, node.id);
        }, onPointerMove: onPointerMove, onPointerUp: (event) => {
            onPointerEnd(event, false);
        }, ref: (element) => {
            onRegisterElement(node.id, element);
        }, style: {
            width: `${String(cardWidth)}px`,
            transform: `translate(${String(position.x)}px, ${String(position.y)}px)`,
        }, children: [node.thumbnailUrl ? (_jsx("div", { className: "od-card-graph-thumb", children: _jsx("img", { alt: node.thumbnailAlt ?? "", draggable: false, loading: "lazy", src: node.thumbnailUrl }) })) : node.media ? (_jsx("div", { className: "od-card-graph-thumb", children: node.media })) : null, _jsxs("div", { className: "od-card-graph-header", "data-card-graph-header": "", children: [_jsxs("div", { className: "od-card-graph-title-row", children: [node.href ? (_jsx("a", { className: "od-card-graph-title-link", href: node.href, onClick: (event) => {
                                    event.stopPropagation();
                                    onLinkClick?.(event, {
                                        nodeId: node.id,
                                        href: node.href ?? "",
                                    });
                                }, children: node.title })) : (_jsx("span", { className: "od-card-graph-title", children: node.title })), _jsx("button", { "aria-label": `Inspect ${node.title}`, "aria-pressed": isSelected, className: "od-card-graph-inspect-btn", onClick: (event) => {
                                    event.stopPropagation();
                                    onSelect(isOnlySelected ? null : { kind: "node", nodeId: node.id });
                                }, title: `Inspect ${node.title}`, type: "button", children: INSPECT_ICON })] }), node.subtitle || node.badge ? (_jsxs("div", { className: "od-card-graph-meta-row", children: [node.subtitle ? (_jsx("span", { className: "od-card-graph-subtitle", children: node.subtitle })) : null, node.badge ? (_jsx("span", { className: "od-card-graph-badge", children: node.badge })) : null] })) : null] }), node.items?.length ? (_jsx("ul", { "aria-label": `${node.title} sub-items`, className: "od-card-graph-items", children: node.items.map((item) => {
                    const itemKey = `${node.id}::${item.id}`;
                    const isItemSelected = activeSelection?.kind === "item" &&
                        activeSelection.nodeId === node.id &&
                        activeSelection.itemId === item.id;
                    const hasLink = connectedItemKeys.has(itemKey);
                    const isSearchHit = matchedItems?.has(itemKey) ?? false;
                    return (_jsxs("li", { className: "od-card-graph-item", "data-card-graph-item": item.id, "data-connected": hasLink ? "true" : "false", "data-depth": String(Math.min(item.depth ?? 0, 3)), "data-search-hit": isSearchHit ? "true" : "false", "data-selected": isItemSelected ? "true" : "false", children: [_jsx("span", { "aria-hidden": "true", className: "od-card-graph-item-dot" }), item.href ? (_jsx("a", { className: "od-card-graph-item-link", href: item.href, onClick: (event) => {
                                    event.stopPropagation();
                                    onLinkClick?.(event, {
                                        nodeId: node.id,
                                        itemId: item.id,
                                        href: item.href ?? "",
                                    });
                                }, children: item.title })) : (_jsx("span", { className: "od-card-graph-item-title", children: item.title })), item.meta ? (_jsx("span", { className: "od-card-graph-item-meta", children: item.meta })) : null, _jsx("button", { "aria-label": `Inspect ${item.title}`, "aria-pressed": isItemSelected, className: "od-card-graph-item-select", onClick: (event) => {
                                    event.stopPropagation();
                                    onSelect(isItemSelected
                                        ? null
                                        : {
                                            kind: "item",
                                            nodeId: node.id,
                                            itemId: item.id,
                                        });
                                }, title: `Highlight links for ${item.title}`, type: "button", children: "\u00B7" })] }, item.id));
                }) })) : null] }));
}
/**
 * Links attach at the header and the rows, so a handle beside the 16:9
 * thumbnail stays clear of them.
 */
function expandHandleY(node, cardWidth, metrics) {
    if (node.thumbnailUrl ?? node.media)
        return Math.round((cardWidth * 9) / 32);
    return metrics?.headerAnchorY ?? 40;
}
/** Small handles beside a card that show and open its hidden links. */
function CardGraphExpandHandles({ node, position, anchorY, cardWidth, isDimmed, label, onExpand, }) {
    const sides = ["start", "end"];
    const top = position.y + anchorY - EXPAND_HANDLE_SIZE / 2;
    return sides.map((side) => {
        const count = node.hiddenLinks?.[side] ?? 0;
        if (count <= 0)
            return null;
        const text = label(node, side, count);
        const x = side === "start"
            ? position.x - EXPAND_HANDLE_GAP
            : position.x + cardWidth + EXPAND_HANDLE_GAP;
        return (_jsxs("button", { "aria-label": text, className: "od-card-graph-expand", "data-dimmed": isDimmed ? "true" : "false", "data-side": side, onClick: (event) => {
                event.stopPropagation();
                onExpand(node.id, side);
            }, style: {
                transform: `translate(${String(x)}px, ${String(top)}px)${side === "start" ? " translateX(-100%)" : ""}`,
            }, title: text, type: "button", children: [side === "start" ? EXPAND_ICONS.start : null, _jsx("span", { children: count }), side === "end" ? EXPAND_ICONS.end : null] }, side));
    });
}
function prefersReducedMotion() {
    return (typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}
function interpolatePositions(from, to, amount) {
    const next = {};
    for (const [id, end] of Object.entries(to)) {
        const start = from[id] ?? end;
        next[id] = {
            x: start.x + (end.x - start.x) * amount,
            y: start.y + (end.y - start.y) * amount,
        };
    }
    return next;
}
/**
 * Show the cards at `target`. A new `generation` glides each card from where
 * it is shown to its new place; the links follow on every frame.
 */
function useTweenedPositions(target, generation) {
    const [tween, setTween] = useState({
        generation,
        from: null,
        progress: 1,
        lastTarget: target,
    });
    let current = tween;
    if (tween.generation !== generation) {
        const shownBefore = tween.from && tween.progress < 1
            ? interpolatePositions(tween.from, tween.lastTarget, easeOutCubic(tween.progress))
            : tween.lastTarget;
        current = {
            generation,
            from: prefersReducedMotion() ? null : shownBefore,
            progress: 0,
            lastTarget: target,
        };
        setTween(current);
    }
    else if (tween.lastTarget !== target) {
        current = { ...tween, lastTarget: target };
        setTween(current);
    }
    const from = current.progress < 1 ? current.from : null;
    const progress = current.progress;
    const shown = useMemo(() => from
        ? interpolatePositions(from, target, easeOutCubic(progress))
        : target, [from, target, progress]);
    const animating = from !== null;
    useEffect(() => {
        if (!animating)
            return;
        let request = 0;
        let startedAt = null;
        const step = (time) => {
            startedAt ??= time;
            const next = Math.min(1, (time - startedAt) / LAYOUT_TWEEN_MS);
            setTween((value) => value.generation === generation ? { ...value, progress: next } : value);
            if (next < 1)
                request = requestAnimationFrame(step);
        };
        request = requestAnimationFrame(step);
        return () => {
            cancelAnimationFrame(request);
        };
    }, [animating, generation]);
    return shown;
}
function computeContentBounds(nodes, edges, positions, metricsByNode, cardWidth) {
    if (nodes.length === 0) {
        return { x: 0, y: 0, width: 640, height: 400 };
    }
    let minX = Number.POSITIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;
    const selfLoopNodes = new Set();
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
function computeSearchMatches(nodes, edges, normalizedQuery) {
    if (!normalizedQuery)
        return null;
    const matchedNodes = new Set();
    const matchedItems = new Set();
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
function computeRenderedEdges(edges, positions, metricsByNode, cardWidth) {
    const groups = new Map();
    for (const edge of edges) {
        const key = edge.sourceNodeId === edge.targetNodeId
            ? `self:${edge.sourceNodeId}`
            : edge.sourceNodeId < edge.targetNodeId
                ? `${edge.sourceNodeId}::${edge.targetNodeId}`
                : `${edge.targetNodeId}::${edge.sourceNodeId}`;
        const list = groups.get(key) ?? [];
        list.push(edge);
        groups.set(key, list);
    }
    const items = [];
    for (const group of groups.values()) {
        for (let index = 0; index < group.length; index += 1) {
            const edge = group[index];
            if (!edge)
                continue;
            const geometry = cardGraphEdgeGeometry(edge, positions, metricsByNode, cardWidth, index, group.length);
            if (!geometry)
                continue;
            items.push({ edge, ...geometry });
        }
    }
    return items;
}
function CardGraphToolbarBar({ searchInputId, searchLabel, searchQuery, onSearchChange, toolbarLeading, toolbarActions, }) {
    const leadingContent = useMemo(() => (_jsxs("div", { className: "od-card-graph-toolbar-main", children: [toolbarLeading, _jsxs("search", { className: "od-card-graph-search", children: [_jsx("label", { className: "od-visually-hidden", htmlFor: searchInputId, children: searchLabel }), SEARCH_ICON, _jsx("input", { "aria-label": searchLabel, autoComplete: "off", id: searchInputId, onChange: (event) => {
                            onSearchChange(event.target.value);
                        }, onKeyDown: (event) => {
                            if (event.key === "Escape" && searchQuery) {
                                event.preventDefault();
                                onSearchChange("");
                            }
                        }, placeholder: searchLabel, spellCheck: false, type: "text", value: searchQuery }), searchQuery ? (_jsx("button", { "aria-label": "Clear filter", className: "od-card-graph-search-clear", onClick: () => {
                            onSearchChange("");
                        }, type: "button", children: CLEAR_ICON })) : null] })] })), [searchInputId, searchLabel, searchQuery, onSearchChange, toolbarLeading]);
    return (_jsx(GraphToolbar, { actions: toolbarActions, className: "od-card-graph-toolbar", leading: leadingContent }));
}
function cardGraphNodeKey(nodes) {
    return nodes.map((node) => node.id).join("\n");
}
function useCardGraphCanvas(nodes, edges, cardWidth, layout, focusNodeIds, activeSelection, setSelection) {
    const stageRef = useRef(null);
    const cardElementsRef = useRef(new Map());
    const dragRef = useRef(null);
    const [canvasState, dispatch] = useReducer(canvasReducer, {
        viewport: { x: 24, y: DEFAULT_TOOLBAR_OFFSET, zoom: 1 },
        userAdjusted: false,
        animate: false,
        stageSize: null,
        toolbarOffset: DEFAULT_TOOLBAR_OFFSET,
        dragOverrides: {},
        draggingNodeIds: [],
        measuredMetrics: {},
        nodeKey: cardGraphNodeKey(nodes),
        layoutGeneration: 0,
    });
    const nodeKey = cardGraphNodeKey(nodes);
    if (canvasState.nodeKey !== nodeKey) {
        // A new set of cards: lay them out again and fit them in the view.
        dispatch({ type: "nodesChanged", nodeKey });
    }
    const layoutViewport = useMemo(() => {
        const size = canvasState.stageSize;
        if (!size || size.width <= 0 || size.height <= 0)
            return undefined;
        return {
            width: Math.max(240, size.width - 48),
            height: Math.max(160, size.height - canvasState.toolbarOffset - 32),
        };
    }, [canvasState.stageSize, canvasState.toolbarOffset]);
    const metricsByNode = useMemo(() => {
        const map = {};
        for (const node of nodes) {
            const estimated = estimateCardGraphMetrics({
                id: node.id,
                hasMedia: Boolean(node.thumbnailUrl ?? node.media),
                hasSubtitle: Boolean(node.subtitle),
                ...(node.items ? { items: node.items } : {}),
            }, cardWidth);
            map[node.id] = canvasState.measuredMetrics[node.id] ?? estimated;
        }
        return map;
    }, [nodes, cardWidth, canvasState.measuredMetrics]);
    // Only the focus layout reads card metrics; other layouts must not run
    // again each time a card is measured.
    const layoutMetrics = layout === "focus" ? metricsByNode : undefined;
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
            ...(focusNodeIds ? { focusNodeIds } : {}),
            ...(layoutMetrics ? { metrics: layoutMetrics } : {}),
        });
    }, [
        nodes,
        edges,
        cardWidth,
        layout,
        layoutViewport,
        focusNodeIds,
        layoutMetrics,
    ]);
    const positions = useMemo(() => {
        const merged = {};
        for (const node of nodes) {
            merged[node.id] =
                canvasState.dragOverrides[node.id] ??
                    snapToGrid(baseLayout.positions[node.id] ?? { x: 80, y: 80 });
        }
        return merged;
    }, [nodes, baseLayout.positions, canvasState.dragOverrides]);
    const shownPositions = useTweenedPositions(positions, canvasState.layoutGeneration);
    const contentBounds = useMemo(() => computeContentBounds(nodes, edges, positions, metricsByNode, cardWidth), [nodes, edges, positions, metricsByNode, cardWidth]);
    const effectiveViewport = useMemo(() => {
        if (!canvasState.userAdjusted && canvasState.stageSize !== null) {
            return computeFitViewport(canvasState.stageSize, contentBounds, canvasState.toolbarOffset);
        }
        return canvasState.viewport;
    }, [
        canvasState.userAdjusted,
        canvasState.stageSize,
        canvasState.toolbarOffset,
        canvasState.viewport,
        contentBounds,
    ]);
    const canvasSize = useMemo(() => ({
        width: Math.ceil(Math.max(baseLayout.width, contentBounds.x + contentBounds.width + 160)),
        height: Math.ceil(Math.max(baseLayout.height, contentBounds.y + contentBounds.height + 160)),
    }), [baseLayout.width, baseLayout.height, contentBounds]);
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
        if (!stageEl)
            return;
        const workspaceEl = stageEl.closest(".od-graph-workspace");
        const toolbarEl = workspaceEl?.querySelector(".od-graph-toolbar") ?? null;
        const handleResize = () => {
            const prev = observedRef.current;
            const measuredW = stageEl.clientWidth;
            const measuredH = stageEl.clientHeight;
            let nextStageSize;
            if (measuredW > 0 && measuredH > 0) {
                const prevSize = prev.stageSize;
                if (prevSize === null ||
                    Math.abs(measuredW - prevSize.width) >= STAGE_RESIZE_THRESHOLD_PX ||
                    Math.abs(measuredH - prevSize.height) >= STAGE_RESIZE_THRESHOLD_PX) {
                    nextStageSize = { width: measuredW, height: measuredH };
                }
            }
            const rawToolbarH = toolbarEl?.offsetHeight ?? 0;
            const computedToolbarOffset = rawToolbarH > 0 ? Math.round(rawToolbarH + 22) : DEFAULT_TOOLBAR_OFFSET;
            const nextToolbarOffset = Math.abs(computedToolbarOffset - prev.toolbarOffset) >= 8
                ? computedToolbarOffset
                : undefined;
            const prevMetrics = prev.measuredMetrics;
            let metricsChanged = false;
            const nextMetrics = {
                ...prevMetrics,
            };
            for (const node of nodes) {
                const el = cardElementsRef.current.get(node.id);
                if (!el)
                    continue;
                const fallback = estimateCardGraphMetrics({
                    id: node.id,
                    hasMedia: Boolean(node.thumbnailUrl ?? node.media),
                    hasSubtitle: Boolean(node.subtitle),
                    ...(node.items ? { items: node.items } : {}),
                }, cardWidth);
                const measured = measureCardElement(el, fallback);
                if (!metricsEqual(prevMetrics[node.id], measured)) {
                    nextMetrics[node.id] = measured;
                    metricsChanged = true;
                }
            }
            if (nextStageSize !== undefined ||
                nextToolbarOffset !== undefined ||
                metricsChanged) {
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
        if (typeof ResizeObserver === "undefined")
            return;
        const observer = new ResizeObserver(handleResize);
        observer.observe(stageEl);
        if (toolbarEl)
            observer.observe(toolbarEl);
        for (const el of cardElementsRef.current.values()) {
            observer.observe(el);
        }
        return () => {
            observer.disconnect();
        };
    }, [nodes, cardWidth]);
    const renderedEdges = useMemo(() => computeRenderedEdges(edges, shownPositions, metricsByNode, cardWidth), [edges, shownPositions, metricsByNode, cardWidth]);
    const handleViewportChange = useCallback((next, reason) => {
        dispatch({
            type: "setViewport",
            viewport: next,
            userAdjusted: true,
            animate: reason === "keyboard" || reason === "double-click",
        });
    }, []);
    const zoomAtStageCenter = useCallback((zoom) => {
        const size = canvasState.stageSize ?? { width: 960, height: 600 };
        dispatch({
            type: "setViewport",
            viewport: zoomGraphViewportAtPoint(effectiveViewport, zoom, { x: size.width / 2, y: size.height / 2 }, VIEWPORT_LIMITS),
            userAdjusted: true,
            animate: true,
        });
    }, [canvasState.stageSize, effectiveViewport]);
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
            viewport: computeFitViewport(size, contentBounds, canvasState.toolbarOffset),
            userAdjusted: true,
            animate: true,
        });
    }, [canvasState.stageSize, canvasState.toolbarOffset, contentBounds]);
    const handleAutoLayout = useCallback(() => {
        dispatch({ type: "resetLayout" });
    }, []);
    const registerCardElement = useCallback((nodeId, element) => {
        if (element) {
            cardElementsRef.current.set(nodeId, element);
        }
        else {
            cardElementsRef.current.delete(nodeId);
        }
    }, []);
    const handleCardPointerDown = useCallback((event, nodeId) => {
        if (event.button !== 0 || isInteractiveTarget(event.target))
            return;
        // A drag on one of the selected cards moves all of them.
        const selected = selectedNodeIds(activeSelection);
        const moved = selected.includes(nodeId) ? selected : [nodeId];
        const group = {};
        for (const id of moved) {
            const start = positions[id];
            if (start)
                group[id] = start;
        }
        group[nodeId] ??= positions[nodeId] ?? { x: 0, y: 0 };
        const itemRow = event.target instanceof Element
            ? event.target.closest("[data-card-graph-item]")
            : null;
        event.stopPropagation();
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = {
            nodeId,
            itemId: itemRow?.dataset.cardGraphItem,
            pointerId: event.pointerId,
            startClientX: event.clientX,
            startClientY: event.clientY,
            group,
            toggle: hasSelectModifier(event) || event.shiftKey,
            moved: false,
        };
    }, [activeSelection, positions]);
    const handleCardPointerMove = useCallback((event) => {
        const drag = dragRef.current;
        if (drag?.pointerId !== event.pointerId)
            return;
        const dx = event.clientX - drag.startClientX;
        const dy = event.clientY - drag.startClientY;
        if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX)
            return;
        if (!drag.moved) {
            // Hold the view still: a fitted view would follow the moved card.
            dispatch({ type: "holdViewport", viewport: effectiveViewport });
        }
        drag.moved = true;
        event.preventDefault();
        event.stopPropagation();
        // Snap the card under the pointer; the other cards keep their offsets.
        const lead = drag.group[drag.nodeId] ?? { x: 0, y: 0 };
        const snapped = snapToGrid({
            x: lead.x + dx / effectiveViewport.zoom,
            y: lead.y + dy / effectiveViewport.zoom,
        });
        const next = {};
        for (const [id, start] of Object.entries(drag.group)) {
            next[id] = {
                x: start.x + snapped.x - lead.x,
                y: start.y + snapped.y - lead.y,
            };
        }
        dispatch({ type: "dragMove", positions: next });
    }, [effectiveViewport]);
    const handleCardPointerEnd = useCallback((event, cancelled) => {
        const drag = dragRef.current;
        if (drag?.pointerId !== event.pointerId)
            return;
        dragRef.current = null;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }
        dispatch({ type: "dragEnd" });
        if (!cancelled && !drag.moved) {
            dispatch({ type: "holdViewport", viewport: effectiveViewport });
            if (drag.toggle) {
                setSelection(toggleNodeSelection(activeSelection, drag.nodeId));
            }
            else {
                setSelection(drag.itemId
                    ? { kind: "item", nodeId: drag.nodeId, itemId: drag.itemId }
                    : { kind: "node", nodeId: drag.nodeId });
            }
        }
    }, [activeSelection, effectiveViewport, setSelection]);
    // An inspector that opens or closes resizes the stage. Hold the view so
    // that the cards stay under the pointer.
    const holdViewport = useCallback(() => {
        dispatch({ type: "holdViewport", viewport: effectiveViewport });
    }, [effectiveViewport]);
    return {
        stageRef,
        viewport: effectiveViewport,
        animateViewport: canvasState.animate,
        draggingNodeIds: canvasState.draggingNodeIds,
        canvasSize,
        positions: shownPositions,
        metricsByNode,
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
        holdViewport,
    };
}
const MARQUEE_THRESHOLD_PX = 4;
/** The cards that touch the frame, in graph coordinates. */
function cardsInFrame(nodes, positions, metricsByNode, cardWidth, frame) {
    const hits = [];
    for (const node of nodes) {
        const pos = positions[node.id];
        if (!pos)
            continue;
        const height = metricsByNode[node.id]?.height ?? 160;
        if (pos.x <= frame.right &&
            pos.x + cardWidth >= frame.left &&
            pos.y <= frame.bottom &&
            pos.y + height >= frame.top) {
            hits.push(node.id);
        }
    }
    return hits;
}
/**
 * Shift+drag on the background draws a frame that selects the cards it
 * touches. With Cmd or Ctrl too, the frame adds to the selection.
 */
function useMarqueeSelection({ nodes, positions, metricsByNode, cardWidth, zoom, stageRef, activeSelection, onSelect, }) {
    const [marquee, setMarquee] = useState(null);
    // The click after a frame must not clear the new selection.
    const suppressClickRef = useRef(false);
    const handlePointerDown = useCallback((event) => {
        suppressClickRef.current = false;
        const stage = stageRef.current;
        if (!stage ||
            event.button !== 0 ||
            !event.shiftKey ||
            !isGraphBackgroundTarget(event.target)) {
            return;
        }
        // The viewport does not pan when the event is prevented.
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        const stageBox = stage.getBoundingClientRect();
        const baseIds = hasSelectModifier(event)
            ? selectedNodeIds(activeSelection)
            : [];
        setMarquee({
            pointerId: event.pointerId,
            originX: event.clientX,
            originY: event.clientY,
            x: event.clientX,
            y: event.clientY,
            stageLeft: stageBox.left,
            stageTop: stageBox.top,
            baseIds,
            ids: baseIds,
        });
    }, [activeSelection, stageRef]);
    const handlePointerMove = useCallback((event) => {
        if (marquee?.pointerId !== event.pointerId)
            return;
        const canvas = event.currentTarget.querySelector(".od-graph-canvas");
        if (!canvas)
            return;
        event.preventDefault();
        const box = canvas.getBoundingClientRect();
        const hits = cardsInFrame(nodes, positions, metricsByNode, cardWidth, {
            left: (Math.min(marquee.originX, event.clientX) - box.left) / zoom,
            right: (Math.max(marquee.originX, event.clientX) - box.left) / zoom,
            top: (Math.min(marquee.originY, event.clientY) - box.top) / zoom,
            bottom: (Math.max(marquee.originY, event.clientY) - box.top) / zoom,
        });
        setMarquee({
            ...marquee,
            x: event.clientX,
            y: event.clientY,
            ids: [...new Set([...marquee.baseIds, ...hits])],
        });
    }, [cardWidth, marquee, metricsByNode, nodes, positions, zoom]);
    const finish = useCallback((event, cancelled) => {
        if (marquee?.pointerId !== event.pointerId)
            return;
        setMarquee(null);
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }
        const distance = Math.hypot(marquee.x - marquee.originX, marquee.y - marquee.originY);
        if (cancelled || distance < MARQUEE_THRESHOLD_PX)
            return;
        suppressClickRef.current = true;
        onSelect(nodeSelection(marquee.ids));
    }, [marquee, onSelect]);
    const handlePointerUp = useCallback((event) => {
        finish(event, false);
    }, [finish]);
    const handlePointerCancel = useCallback((event) => {
        finish(event, true);
    }, [finish]);
    const cancel = useCallback(() => {
        setMarquee(null);
    }, []);
    const consumeClick = useCallback(() => {
        const suppressed = suppressClickRef.current;
        suppressClickRef.current = false;
        return suppressed;
    }, []);
    return {
        marquee,
        handlePointerDown,
        handlePointerMove,
        handlePointerUp,
        handlePointerCancel,
        cancel,
        consumeClick,
    };
}
function MarqueeFrame({ marquee }) {
    return (_jsx("div", { "aria-hidden": "true", className: "od-card-graph-marquee", style: {
            left: `${String(Math.min(marquee.originX, marquee.x) - marquee.stageLeft)}px`,
            top: `${String(Math.min(marquee.originY, marquee.y) - marquee.stageTop)}px`,
            width: `${String(Math.abs(marquee.x - marquee.originX))}px`,
            height: `${String(Math.abs(marquee.y - marquee.originY))}px`,
        } }));
}
/** The cards and links of a selection, and the cards at their other ends. */
function highlightSelection(selection, edges) {
    if (!selection)
        return null;
    const nodeIds = new Set(selectedNodeIds(selection));
    const edgeIds = new Set();
    for (const edge of edges) {
        if (edgeMatchesSelection(edge, selection)) {
            edgeIds.add(edge.id);
            nodeIds.add(edge.sourceNodeId);
            nodeIds.add(edge.targetNodeId);
        }
    }
    return { nodeIds, edgeIds };
}
function connectedItemKeysOf(edges) {
    const keys = new Set();
    for (const edge of edges) {
        if (edge.sourceItemId) {
            keys.add(`${edge.sourceNodeId}::${edge.sourceItemId}`);
        }
        if (edge.targetItemId) {
            keys.add(`${edge.targetNodeId}::${edge.targetItemId}`);
        }
    }
    return keys;
}
function CardGraphEdgeLayer({ canvasSize, renderedEdges, selection, highlighted, searchMatches, onSelect, }) {
    return (_jsx(GraphEdges, { height: canvasSize.height, width: canvasSize.width, children: renderedEdges.map(({ edge, path, labelX, labelY, selfLoop }) => {
            const isSelected = selection?.kind === "edge" && selection.edgeId === edge.id;
            const isEmphasized = highlighted?.edgeIds.has(edge.id) ?? false;
            const isDimmedBySelection = highlighted !== null && !highlighted.edgeIds.has(edge.id);
            const isDimmedBySearch = searchMatches !== null &&
                !searchMatches.matchedNodes.has(edge.sourceNodeId) &&
                !searchMatches.matchedNodes.has(edge.targetNodeId);
            return (_jsx(GraphEdge, { "aria-label": edge.accessibleLabel ??
                    edge.label ??
                    `Link ${edge.sourceNodeId} to ${edge.targetNodeId}`, className: "od-card-graph-edge", dashed: edge.dashed ?? false, "data-dimmed": isDimmedBySelection || isDimmedBySearch ? "true" : "false", "data-emphasized": isEmphasized ? "true" : "false", "data-self-loop": selfLoop ? "true" : "false", directed: edge.directed ?? true, ...(edge.tone !== undefined ? { "data-tone": edge.tone } : {}), ...(edge.label !== undefined ? { label: edge.label } : {}), labelX: labelX, labelY: labelY, onSelect: () => {
                    onSelect({ kind: "edge", edgeId: edge.id });
                }, path: path, selected: isSelected }, edge.id));
        }) }));
}
function isEditableTarget(target) {
    return (target instanceof HTMLElement &&
        (target.isContentEditable ||
            target.closest("input, select, textarea") !== null));
}
/**
 * Escape clears the selection, Delete reports it, and Cmd+A selects all. The
 * keys work in the whole graph, as the inspector takes the focus when it opens.
 */
function useSelectionKeys({ nodes, activeSelection, framing, cancelFrame, onSelect, onNodesDelete, }) {
    return useCallback((event) => {
        if (event.defaultPrevented || isEditableTarget(event.target))
            return;
        if (event.key === "Escape" && (framing || activeSelection)) {
            event.preventDefault();
            cancelFrame();
            onSelect(null);
        }
        else if ((event.key === "Delete" || event.key === "Backspace") &&
            onNodesDelete) {
            const ids = selectedNodeIds(activeSelection);
            if (ids.length === 0)
                return;
            event.preventDefault();
            onNodesDelete(ids);
        }
        else if (hasSelectModifier(event) && event.key.toLowerCase() === "a") {
            event.preventDefault();
            onSelect(nodeSelection(nodes.map((node) => node.id)));
        }
    }, [activeSelection, cancelFrame, framing, nodes, onNodesDelete, onSelect]);
}
/** A reusable pannable, zoomable, draggable 2D graph of rich cards with nested sub-items and directed links. */
export function CardGraph({ "aria-label": ariaLabel, nodes, edges, cardWidth = CARD_GRAPH_DEFAULT_WIDTH, layout = "force", focusNodeIds, fullPage = false, emptyTitle = "No items in graph", emptyDescription = "Add items to see them arranged here.", searchLabel = "Filter graph", initialSelection = null, selection: controlledSelection, onSelectionChange, onLinkClick, onNodeDoubleClick, onNodesDelete, onNodeExpand, expandLabel = defaultExpandLabel, toolbarLeading, toolbarActions, inspector, className, }) {
    const searchInputId = useId();
    const [uncontrolledSelection, setUncontrolledSelection] = useState(initialSelection);
    const [searchQuery, setSearchQuery] = useState("");
    const activeSelection = controlledSelection !== undefined
        ? controlledSelection
        : uncontrolledSelection;
    const setSelection = useCallback((next) => {
        if (controlledSelection === undefined) {
            setUncontrolledSelection(next);
        }
        onSelectionChange?.(next);
    }, [controlledSelection, onSelectionChange]);
    const { stageRef, viewport, animateViewport, draggingNodeIds, canvasSize, positions, metricsByNode, renderedEdges, handleViewportChange, handleZoomIn, handleZoomOut, handleZoomReset, handleFitView, handleAutoLayout, registerCardElement, handleCardPointerDown, handleCardPointerMove, handleCardPointerEnd, holdViewport, } = useCardGraphCanvas(nodes, edges, cardWidth, layout, focusNodeIds, activeSelection, setSelection);
    const selectInGraph = useCallback((next) => {
        holdViewport();
        setSelection(next);
    }, [holdViewport, setSelection]);
    const { marquee, handlePointerDown: handleMarqueeStart, handlePointerMove: handleMarqueeMove, handlePointerUp: handleMarqueeEnd, handlePointerCancel: handleMarqueeCancel, cancel: cancelMarquee, consumeClick: consumeMarqueeClick, } = useMarqueeSelection({
        nodes,
        positions,
        metricsByNode,
        cardWidth,
        zoom: viewport.zoom,
        stageRef,
        activeSelection,
        onSelect: selectInGraph,
    });
    // A frame that is drawn shows the cards it will select.
    const shownSelection = useMemo(() => (marquee ? nodeSelection(marquee.ids) : activeSelection), [marquee, activeSelection]);
    const shownNodeIds = useMemo(() => new Set(selectedNodeIds(shownSelection)), [shownSelection]);
    const handleKeyDown = useSelectionKeys({
        nodes,
        activeSelection,
        framing: marquee !== null,
        cancelFrame: cancelMarquee,
        onSelect: selectInGraph,
        onNodesDelete,
    });
    const searchMatches = useMemo(() => computeSearchMatches(nodes, edges, searchQuery.trim().toLowerCase()), [nodes, edges, searchQuery]);
    const highlighted = useMemo(() => highlightSelection(shownSelection, edges), [shownSelection, edges]);
    const connectedItemKeys = useMemo(() => connectedItemKeysOf(edges), [edges]);
    const toolbar = useMemo(() => (_jsx(CardGraphToolbarBar, { onSearchChange: setSearchQuery, searchInputId: searchInputId, searchLabel: searchLabel, searchQuery: searchQuery, toolbarActions: toolbarActions, toolbarLeading: toolbarLeading })), [searchInputId, searchLabel, searchQuery, toolbarActions, toolbarLeading]);
    const draggedNodes = new Set(draggingNodeIds);
    return (_jsx(GraphWorkspace, { "aria-label": ariaLabel, className: classes("od-card-graph", className), fullPage: fullPage, inspector: inspector, onKeyDown: handleKeyDown, toolbar: toolbar, children: _jsxs("div", { className: "od-card-graph-stage", ref: stageRef, children: [nodes.length === 0 ? (_jsx(GraphEmptyState, { description: emptyDescription, icon: EMPTY_GRAPH_ICON, title: emptyTitle })) : (_jsxs(GraphViewport, { "aria-label": ariaLabel, canvasClassName: "od-card-graph-canvas", className: "od-card-graph-viewport", "data-animating": animateViewport ? "true" : "false", canvasHeight: canvasSize.height, canvasWidth: canvasSize.width, doubleClickZoom: true, onClick: (event) => {
                        if (consumeMarqueeClick())
                            return;
                        if (isGraphBackgroundTarget(event.target)) {
                            selectInGraph(null);
                        }
                    }, onPointerCancel: handleMarqueeCancel, onPointerDown: handleMarqueeStart, onPointerMove: handleMarqueeMove, onPointerUp: handleMarqueeEnd, onViewportChange: handleViewportChange, viewport: viewport, viewportLimits: VIEWPORT_LIMITS, wheelBehavior: "zoom", children: [_jsx(CardGraphEdgeLayer, { canvasSize: canvasSize, highlighted: highlighted, onSelect: selectInGraph, renderedEdges: renderedEdges, searchMatches: searchMatches, selection: activeSelection }), nodes.map((node) => {
                            const isDimmedBySelection = highlighted !== null && !highlighted.nodeIds.has(node.id);
                            const isDimmedBySearch = searchMatches !== null &&
                                !searchMatches.matchedNodes.has(node.id);
                            return (_jsx(CardGraphCard, { activeSelection: shownSelection, cardWidth: cardWidth, connectedItemKeys: connectedItemKeys, isDimmed: isDimmedBySelection || isDimmedBySearch, isDragging: draggedNodes.has(node.id), isSelected: shownNodeIds.has(node.id), matchedItems: searchMatches?.matchedItems ?? null, node: node, ...(onLinkClick ? { onLinkClick } : {}), ...(onNodeDoubleClick
                                    ? { onDoubleClick: onNodeDoubleClick }
                                    : {}), onPointerDown: handleCardPointerDown, onPointerEnd: handleCardPointerEnd, onPointerMove: handleCardPointerMove, onRegisterElement: registerCardElement, onSelect: selectInGraph, position: positions[node.id] ?? { x: 0, y: 0 } }, node.id));
                        }), onNodeExpand
                            ? nodes.map((node) => node.hiddenLinks ? (_jsx(CardGraphExpandHandles, { anchorY: expandHandleY(node, cardWidth, metricsByNode[node.id]), cardWidth: cardWidth, isDimmed: (highlighted !== null &&
                                    !highlighted.nodeIds.has(node.id)) ||
                                    (searchMatches !== null &&
                                        !searchMatches.matchedNodes.has(node.id)), label: expandLabel, node: node, onExpand: onNodeExpand, position: positions[node.id] ?? { x: 0, y: 0 } }, `expand-${node.id}`)) : null)
                            : null] })), marquee ? _jsx(MarqueeFrame, { marquee: marquee }) : null, nodes.length > 0 ? (_jsx(GraphViewportControls, { className: "od-card-graph-dock", onAutomaticLayout: handleAutoLayout, onFitView: handleFitView, onZoomIn: handleZoomIn, onZoomOut: handleZoomOut, onZoomReset: handleZoomReset, variant: "compact", zoomInDisabled: viewport.zoom >= (VIEWPORT_LIMITS.maxZoom ?? 2.5), zoomLevel: viewport.zoom, zoomOutDisabled: viewport.zoom <= (VIEWPORT_LIMITS.minZoom ?? 0.05) })) : null] }) }));
}
//# sourceMappingURL=CardGraph.js.map