import type { GraphPoint, GraphSize } from "./GraphLayout.js";

export const CARD_GRAPH_DEFAULT_WIDTH = 208;
const THUMB_ASPECT = 9 / 16;
const HEADER_BASE_HEIGHT = 54;
const SUBTITLE_EXTRA_HEIGHT = 18;
const ITEMS_CONTAINER_PADDING = 10;
const SUB_ITEM_ROW_HEIGHT = 30;
const SELF_LOOP_MARGIN = 76;

export interface CardGraphLayoutItem {
  readonly id: string;
}

export interface CardGraphLayoutNode {
  readonly id: string;
  readonly hasMedia?: boolean;
  readonly hasSubtitle?: boolean;
  readonly items?: readonly CardGraphLayoutItem[];
}

export interface CardGraphLayoutEdge {
  readonly id: string;
  readonly sourceNodeId: string;
  readonly sourceItemId?: string;
  readonly targetNodeId: string;
  readonly targetItemId?: string;
}

export interface CardGraphMeasuredMetrics {
  readonly height: number;
  readonly headerAnchorY: number;
  readonly itemAnchorY: Readonly<Record<string, number>>;
}

export interface CardGraphLayoutOptions {
  readonly cardWidth?: number;
  readonly padding?: number;
  readonly horizontalGap?: number;
  readonly verticalGap?: number;
}

export interface CardGraphLayoutResult {
  readonly width: number;
  readonly height: number;
  readonly positions: Readonly<Record<string, GraphPoint>>;
  readonly sizes: Readonly<Record<string, GraphSize>>;
}

export interface CardGraphEdgeGeometry {
  readonly path: string;
  readonly labelX: number;
  readonly labelY: number;
  readonly selfLoop: boolean;
}

/** Estimate the default size and vertical anchor offsets of a card before DOM measurement. */
export function estimateCardGraphMetrics(
  node: CardGraphLayoutNode,
  cardWidth: number = CARD_GRAPH_DEFAULT_WIDTH,
): CardGraphMeasuredMetrics {
  const thumbHeight = node.hasMedia ? Math.round(cardWidth * THUMB_ASPECT) : 0;
  const headerHeight =
    HEADER_BASE_HEIGHT + (node.hasSubtitle ? SUBTITLE_EXTRA_HEIGHT : 0);
  const headerAnchorY = thumbHeight + Math.round(headerHeight / 2);
  const items = node.items ?? [];
  const itemAnchorY: Record<string, number> = {};
  let cursorY = thumbHeight + headerHeight;
  if (items.length > 0) {
    cursorY += ITEMS_CONTAINER_PADDING / 2;
    for (const item of items) {
      itemAnchorY[item.id] = cursorY + Math.round(SUB_ITEM_ROW_HEIGHT / 2);
      cursorY += SUB_ITEM_ROW_HEIGHT;
    }
    cursorY += ITEMS_CONTAINER_PADDING / 2;
  }
  return {
    height: cursorY,
    headerAnchorY,
    itemAnchorY,
  };
}

function buildAdjacency(
  nodeIds: readonly string[],
  edges: readonly CardGraphLayoutEdge[],
) {
  const idSet = new Set(nodeIds);
  const neighbors = new Map<string, Set<string>>();
  const selfLinkCount = new Map<string, number>();
  for (const id of nodeIds) {
    neighbors.set(id, new Set());
    selfLinkCount.set(id, 0);
  }
  for (const edge of edges) {
    if (!idSet.has(edge.sourceNodeId) || !idSet.has(edge.targetNodeId)) {
      continue;
    }
    if (edge.sourceNodeId === edge.targetNodeId) {
      selfLinkCount.set(
        edge.sourceNodeId,
        (selfLinkCount.get(edge.sourceNodeId) ?? 0) + 1,
      );
      continue;
    }
    neighbors.get(edge.sourceNodeId)?.add(edge.targetNodeId);
    neighbors.get(edge.targetNodeId)?.add(edge.sourceNodeId);
  }
  return { neighbors, selfLinkCount };
}

function findComponents(
  nodeIds: readonly string[],
  neighbors: ReadonlyMap<string, ReadonlySet<string>>,
): string[][] {
  const visited = new Set<string>();
  const components: string[][] = [];
  for (const start of nodeIds) {
    if (visited.has(start)) continue;
    const queue = [start];
    visited.add(start);
    const component: string[] = [];
    for (const current of queue) {
      component.push(current);
      const adjacent = neighbors.get(current);
      if (!adjacent) continue;
      for (const next of adjacent) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }
    components.push(component);
  }
  return components;
}

function layoutConnectedComponent(
  componentIds: readonly string[],
  neighbors: ReadonlyMap<string, ReadonlySet<string>>,
  selfLinkCount: ReadonlyMap<string, number>,
  sizes: Readonly<Record<string, GraphSize>>,
  cardWidth: number,
  horizontalGap: number,
  verticalGap: number,
): Record<string, GraphPoint> {
  if (componentIds.length === 1) {
    const only = componentIds[0];
    return only === undefined ? {} : { [only]: { x: 0, y: 0 } };
  }

  // Seed deterministically from the highest-degree node via BFS layers so
  // related cards start close together before force relaxation.
  const ordered = [...componentIds].sort((a, b) => {
    const degreeDiff =
      (neighbors.get(b)?.size ?? 0) - (neighbors.get(a)?.size ?? 0);
    return degreeDiff !== 0 ? degreeDiff : a.localeCompare(b);
  });
  const root = ordered[0];
  if (root === undefined) return {};

  const layerByNode = new Map<string, number>([[root, 0]]);
  const queue = [root];
  for (const current of queue) {
    const currentLayer = layerByNode.get(current) ?? 0;
    const adjacent = [...(neighbors.get(current) ?? [])].sort((a, b) =>
      a.localeCompare(b),
    );
    for (const next of adjacent) {
      if (!layerByNode.has(next)) {
        layerByNode.set(next, currentLayer + 1);
        queue.push(next);
      }
    }
  }

  const layers = new Map<number, string[]>();
  for (const id of ordered) {
    const layer = layerByNode.get(id) ?? 0;
    const bucket = layers.get(layer) ?? [];
    bucket.push(id);
    layers.set(layer, bucket);
  }

  const posX = new Map<string, number>();
  const posY = new Map<string, number>();
  const colStep = cardWidth + horizontalGap + 24;
  const sortedLayers = [...layers.keys()].sort((a, b) => a - b);
  for (const layer of sortedLayers) {
    const ids = layers.get(layer) ?? [];
    const totalHeight = ids.reduce(
      (sum, id) => sum + (sizes[id]?.height ?? 160) + verticalGap,
      -verticalGap,
    );
    let y = -totalHeight / 2;
    for (const id of ids) {
      const h = sizes[id]?.height ?? 160;
      posX.set(id, layer * colStep);
      posY.set(id, y);
      y += h + verticalGap;
    }
  }

  // Deterministic force-directed relaxation for natural clustering without overlap.
  const idealDistance = cardWidth + horizontalGap + 30;
  const iterations = 90;
  for (let step = 0; step < iterations; step += 1) {
    const cooling = 1 - step / iterations;
    const forceX = new Map<string, number>();
    const forceY = new Map<string, number>();
    for (const id of componentIds) {
      forceX.set(id, 0);
      forceY.set(id, 0);
    }

    for (let i = 0; i < componentIds.length; i += 1) {
      const idA = componentIds[i];
      if (idA === undefined) continue;
      const sizeA = sizes[idA] ?? { width: cardWidth, height: 160 };
      const extraRightA =
        (selfLinkCount.get(idA) ?? 0) > 0 ? SELF_LOOP_MARGIN : 0;
      const cxA = (posX.get(idA) ?? 0) + (sizeA.width + extraRightA) / 2;
      const cyA = (posY.get(idA) ?? 0) + sizeA.height / 2;

      for (let j = i + 1; j < componentIds.length; j += 1) {
        const idB = componentIds[j];
        if (idB === undefined) continue;
        const sizeB = sizes[idB] ?? { width: cardWidth, height: 160 };
        const extraRightB =
          (selfLinkCount.get(idB) ?? 0) > 0 ? SELF_LOOP_MARGIN : 0;
        const cxB = (posX.get(idB) ?? 0) + (sizeB.width + extraRightB) / 2;
        const cyB = (posY.get(idB) ?? 0) + sizeB.height / 2;

        let dx = cxB - cxA;
        let dy = cyB - cyA;
        const distSq = dx * dx + dy * dy;
        const dist = Math.sqrt(distSq) || 1;
        if (dx === 0 && dy === 0) {
          dx = 1;
          dy = 0.5;
        }
        const ux = dx / dist;
        const uy = dy / dist;

        const minX =
          (sizeA.width + extraRightA + sizeB.width + extraRightB) / 2 +
          horizontalGap;
        const minY = (sizeA.height + sizeB.height) / 2 + verticalGap;
        const overlapX = minX - Math.abs(dx);
        const overlapY = minY - Math.abs(dy);

        // Repulsion between all nodes, stronger when bounding boxes encroach.
        const repulse =
          (idealDistance * idealDistance * 0.22) / Math.max(dist, 48);
        let fx = -ux * repulse;
        let fy = -uy * repulse;
        if (overlapX > 0 && overlapY > 0) {
          if (overlapX < overlapY) {
            fx += (dx >= 0 ? -1 : 1) * overlapX * 0.45;
          } else {
            fy += (dy >= 0 ? -1 : 1) * overlapY * 0.45;
          }
        }

        // Spring attraction along edges.
        if (neighbors.get(idA)?.has(idB)) {
          const pull = (dist - idealDistance) * 0.09;
          fx += ux * pull;
          fy += uy * pull;
        }

        forceX.set(idA, (forceX.get(idA) ?? 0) + fx);
        forceY.set(idA, (forceY.get(idA) ?? 0) + fy);
        forceX.set(idB, (forceX.get(idB) ?? 0) - fx);
        forceY.set(idB, (forceY.get(idB) ?? 0) - fy);
      }
    }

    const maxStep = 34 * (0.25 + 0.75 * cooling);
    for (const id of componentIds) {
      const fx = forceX.get(id) ?? 0;
      const fy = forceY.get(id) ?? 0;
      const mag = Math.hypot(fx, fy);
      if (mag > 0.01) {
        const scale = Math.min(mag, maxStep) / mag;
        posX.set(id, (posX.get(id) ?? 0) + fx * scale);
        posY.set(id, (posY.get(id) ?? 0) + fy * scale);
      }
    }
  }

  // Final deterministic axis-aligned overlap resolution pass to guarantee clean separation.
  for (let pass = 0; pass < 40; pass += 1) {
    let moved = false;
    for (let i = 0; i < componentIds.length; i += 1) {
      const idA = componentIds[i];
      if (idA === undefined) continue;
      const sizeA = sizes[idA] ?? { width: cardWidth, height: 160 };
      const extraA = (selfLinkCount.get(idA) ?? 0) > 0 ? SELF_LOOP_MARGIN : 0;
      const ax = posX.get(idA) ?? 0;
      const ay = posY.get(idA) ?? 0;
      const acx = ax + (sizeA.width + extraA) / 2;
      const acy = ay + sizeA.height / 2;

      for (let j = i + 1; j < componentIds.length; j += 1) {
        const idB = componentIds[j];
        if (idB === undefined) continue;
        const sizeB = sizes[idB] ?? { width: cardWidth, height: 160 };
        const extraB = (selfLinkCount.get(idB) ?? 0) > 0 ? SELF_LOOP_MARGIN : 0;
        const bx = posX.get(idB) ?? 0;
        const by = posY.get(idB) ?? 0;
        const bcx = bx + (sizeB.width + extraB) / 2;
        const bcy = by + sizeB.height / 2;

        const dx = bcx - acx;
        const dy = bcy - acy;
        const reqX =
          (sizeA.width + extraA + sizeB.width + extraB) / 2 + horizontalGap;
        const reqY = (sizeA.height + sizeB.height) / 2 + verticalGap;
        const ox = reqX - Math.abs(dx);
        const oy = reqY - Math.abs(dy);
        if (ox > 0.5 && oy > 0.5) {
          moved = true;
          if (ox <= oy) {
            const shift = (ox / 2 + 1) * (dx >= 0 ? 1 : -1);
            posX.set(idA, ax - shift);
            posX.set(idB, bx + shift);
          } else {
            const shift = (oy / 2 + 1) * (dy >= 0 ? 1 : -1);
            posY.set(idA, ay - shift);
            posY.set(idB, by + shift);
          }
        }
      }
    }
    if (!moved) break;
  }

  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  for (const id of componentIds) {
    minX = Math.min(minX, posX.get(id) ?? 0);
    minY = Math.min(minY, posY.get(id) ?? 0);
  }
  const result: Record<string, GraphPoint> = {};
  for (const id of componentIds) {
    result[id] = {
      x: Math.round((posX.get(id) ?? 0) - minX),
      y: Math.round((posY.get(id) ?? 0) - minY),
    };
  }
  return result;
}

/** Compute deterministic, collision-free positions for a general graph of rich cards. */
export function layoutCardGraph(
  nodes: readonly CardGraphLayoutNode[],
  edges: readonly CardGraphLayoutEdge[],
  options: CardGraphLayoutOptions = {},
): CardGraphLayoutResult {
  const cardWidth = options.cardWidth ?? CARD_GRAPH_DEFAULT_WIDTH;
  const padding = options.padding ?? 80;
  const horizontalGap = options.horizontalGap ?? 104;
  const verticalGap = options.verticalGap ?? 64;

  const seen = new Set<string>();
  const sizes: Record<string, GraphSize> = {};
  const nodeIds: string[] = [];
  for (const node of nodes) {
    if (seen.has(node.id)) {
      throw new Error(`Duplicate card graph node ID "${node.id}".`);
    }
    seen.add(node.id);
    nodeIds.push(node.id);
    const metrics = estimateCardGraphMetrics(node, cardWidth);
    sizes[node.id] = { width: cardWidth, height: metrics.height };
  }

  if (nodes.length === 0) {
    return { width: 640, height: 400, positions: {}, sizes: {} };
  }

  const { neighbors, selfLinkCount } = buildAdjacency(nodeIds, edges);
  const allComponents = findComponents(nodeIds, neighbors);

  const connected: string[][] = [];
  const isolated: string[] = [];
  for (const comp of allComponents) {
    const first = comp[0];
    if (
      comp.length === 1 &&
      first !== undefined &&
      (selfLinkCount.get(first) ?? 0) === 0
    ) {
      isolated.push(first);
    } else {
      connected.push(comp);
    }
  }
  connected.sort((a, b) => b.length - a.length);

  const positions: Record<string, GraphPoint> = {};
  const componentGapX = 120;
  const componentGapY = 96;
  const maxRowWidth = Math.max(
    1280,
    Math.round(Math.sqrt(nodes.length) * (cardWidth + horizontalGap) * 1.4),
  );

  let cursorX = padding;
  let cursorY = padding;
  let rowHeight = 0;

  for (const comp of connected) {
    const local = layoutConnectedComponent(
      comp,
      neighbors,
      selfLinkCount,
      sizes,
      cardWidth,
      horizontalGap,
      verticalGap,
    );
    let compWidth = 0;
    let compHeight = 0;
    for (const id of comp) {
      const p = local[id] ?? { x: 0, y: 0 };
      const s = sizes[id] ?? { width: cardWidth, height: 160 };
      const selfExtra = (selfLinkCount.get(id) ?? 0) > 0 ? SELF_LOOP_MARGIN : 0;
      compWidth = Math.max(compWidth, p.x + s.width + selfExtra);
      compHeight = Math.max(compHeight, p.y + s.height);
    }
    if (cursorX > padding && cursorX + compWidth > maxRowWidth) {
      cursorX = padding;
      cursorY += rowHeight + componentGapY;
      rowHeight = 0;
    }
    for (const id of comp) {
      const p = local[id] ?? { x: 0, y: 0 };
      positions[id] = { x: cursorX + p.x, y: cursorY + p.y };
    }
    cursorX += compWidth + componentGapX;
    rowHeight = Math.max(rowHeight, compHeight);
  }

  if (isolated.length > 0) {
    const startY =
      connected.length > 0 ? cursorY + rowHeight + componentGapY : padding;
    const cols = Math.max(
      2,
      Math.min(5, Math.ceil(Math.sqrt(isolated.length * 1.4))),
    );
    const isoGapX = 48;
    const isoGapY = 48;
    let rowTop = startY;
    for (let index = 0; index < isolated.length; index += cols) {
      const slice = isolated.slice(index, index + cols);
      let sliceHeight = 0;
      for (let col = 0; col < slice.length; col += 1) {
        const id = slice[col];
        if (id === undefined) continue;
        positions[id] = {
          x: padding + col * (cardWidth + isoGapX),
          y: rowTop,
        };
        sliceHeight = Math.max(sliceHeight, sizes[id]?.height ?? 160);
      }
      rowTop += sliceHeight + isoGapY;
    }
  }

  let maxX = 640;
  let maxY = 400;
  for (const id of nodeIds) {
    const p = positions[id] ?? { x: 0, y: 0 };
    const s = sizes[id] ?? { width: cardWidth, height: 160 };
    const selfExtra =
      (selfLinkCount.get(id) ?? 0) > 0 ? SELF_LOOP_MARGIN + 32 : 0;
    maxX = Math.max(maxX, p.x + s.width + selfExtra + padding);
    maxY = Math.max(maxY, p.y + s.height + padding);
  }

  return {
    width: Math.ceil(maxX),
    height: Math.ceil(maxY),
    positions,
    sizes,
  };
}

function resolveAnchorY(
  itemId: string | undefined,
  metrics: CardGraphMeasuredMetrics,
): number {
  if (itemId !== undefined) {
    const y = metrics.itemAnchorY[itemId];
    if (y !== undefined) return y;
  }
  return metrics.headerAnchorY;
}

/** Compute the SVG cubic Bézier path and label coordinates for one card-graph edge. */
export function cardGraphEdgeGeometry(
  edge: CardGraphLayoutEdge,
  positions: Readonly<Record<string, GraphPoint>>,
  metricsByNode: Readonly<Record<string, CardGraphMeasuredMetrics>>,
  cardWidth: number,
  parallelIndex: number,
  parallelCount: number,
): CardGraphEdgeGeometry | null {
  const srcPos = positions[edge.sourceNodeId];
  const tgtPos = positions[edge.targetNodeId];
  const srcMetrics = metricsByNode[edge.sourceNodeId];
  const tgtMetrics = metricsByNode[edge.targetNodeId];
  if (!srcPos || !tgtPos || !srcMetrics || !tgtMetrics) {
    return null;
  }

  const y1Base = srcPos.y + resolveAnchorY(edge.sourceItemId, srcMetrics);
  const y2Base = tgtPos.y + resolveAnchorY(edge.targetItemId, tgtMetrics);

  if (edge.sourceNodeId === edge.targetNodeId) {
    const rightX = srcPos.x + cardWidth;
    const sameAnchor = Math.abs(y2Base - y1Base) < 12;
    const startY = sameAnchor ? y1Base - 11 : y1Base;
    const endY = sameAnchor ? y2Base + 11 : y2Base;
    const reach = 64 + parallelIndex * 38;
    const verticalSpread = sameAnchor ? 24 + parallelIndex * 10 : 10;
    const c1x = rightX + reach;
    const c1y = startY - (startY <= endY ? verticalSpread : -verticalSpread);
    const c2x = rightX + reach;
    const c2y = endY + (startY <= endY ? verticalSpread : -verticalSpread);
    const path = `M ${String(rightX)} ${String(startY)} C ${String(c1x)} ${String(c1y)}, ${String(c2x)} ${String(c2y)}, ${String(rightX + 2)} ${String(endY)}`;
    // Exact cubic Bézier midpoint at t = 0.5
    const labelX = Math.round(
      0.125 * rightX + 0.375 * c1x + 0.375 * c2x + 0.125 * (rightX + 2),
    );
    const labelY = Math.round(
      0.125 * startY + 0.375 * c1y + 0.375 * c2y + 0.125 * endY,
    );
    return { path, labelX, labelY, selfLoop: true };
  }

  const parallelOffset = (parallelIndex - (parallelCount - 1) / 2) * 28;
  const srcLeft = srcPos.x;
  const srcRight = srcPos.x + cardWidth;
  const tgtLeft = tgtPos.x;
  const tgtRight = tgtPos.x + cardWidth;

  let x1: number;
  let x2: number;
  let c1x: number;
  let c2x: number;
  let c1y = y1Base + parallelOffset;
  let c2y = y2Base + parallelOffset;

  if (tgtLeft >= srcRight - 20) {
    // Target is to the right of source.
    x1 = srcRight;
    x2 = tgtLeft;
    const span = Math.max(48, (x2 - x1) * 0.45);
    c1x = x1 + span;
    c2x = x2 - span;
  } else if (srcLeft >= tgtRight - 20) {
    // Target is to the left of source.
    x1 = srcLeft;
    x2 = tgtRight;
    const span = Math.max(48, (x1 - x2) * 0.45);
    c1x = x1 - span;
    c2x = x2 + span;
  } else {
    // Cards overlap horizontally (stacked vertically): route cleanly out the right side.
    x1 = srcRight;
    x2 = tgtRight;
    const bow = 64 + Math.abs(parallelOffset) + parallelIndex * 18;
    const outerX = Math.max(x1, x2) + bow;
    c1x = outerX;
    c2x = outerX;
    c1y = y1Base;
    c2y = y2Base;
  }

  const path = `M ${String(x1)} ${String(y1Base)} C ${String(c1x)} ${String(c1y)}, ${String(c2x)} ${String(c2y)}, ${String(x2)} ${String(y2Base)}`;
  const labelX = Math.round(
    0.125 * x1 + 0.375 * c1x + 0.375 * c2x + 0.125 * x2,
  );
  const labelY = Math.round(
    0.125 * y1Base + 0.375 * c1y + 0.375 * c2y + 0.125 * y2Base,
  );
  return { path, labelX, labelY, selfLoop: false };
}
