import type { GraphPoint, GraphSize } from "./GraphLayout.js";

export const CARD_GRAPH_DEFAULT_WIDTH = 208;
const THUMB_ASPECT = 9 / 16;
const HEADER_BASE_HEIGHT = 54;
const SUBTITLE_EXTRA_HEIGHT = 18;
const ITEMS_CONTAINER_PADDING = 10;
const SUB_ITEM_ROW_HEIGHT = 30;
const SELF_LOOP_MARGIN = 64;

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

export type CardGraphLayoutMode = "force" | "layered" | "focus";

export interface CardGraphLayoutOptions {
  readonly cardWidth?: number;
  readonly padding?: number;
  readonly horizontalGap?: number;
  readonly verticalGap?: number;
  readonly layout?: CardGraphLayoutMode;
  readonly viewport?: GraphSize;
  /** The `focus` layout puts the first ID in the center column. */
  readonly focusNodeIds?: readonly string[];
  /** Measured card metrics. The `focus` layout aligns cards with them. */
  readonly metrics?: Readonly<Record<string, CardGraphMeasuredMetrics>>;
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
  const outEdges = new Map<string, Set<string>>();
  const inEdges = new Map<string, Set<string>>();
  const selfLinkCount = new Map<string, number>();
  for (const id of nodeIds) {
    neighbors.set(id, new Set());
    outEdges.set(id, new Set());
    inEdges.set(id, new Set());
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
    outEdges.get(edge.sourceNodeId)?.add(edge.targetNodeId);
    inEdges.get(edge.targetNodeId)?.add(edge.sourceNodeId);
  }
  return { neighbors, outEdges, inEdges, selfLinkCount };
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
  const colStep = cardWidth + horizontalGap;
  const sortedLayers = [...layers.keys()].sort((a, b) => a - b);

  // Balance hub-and-spoke roots: when layer 1 has several nodes, place half of
  // its leaf neighbors to the left of the root so the component stays compact.
  const layer1 = layers.get(1);
  if (layer1 && layer1.length >= 4) {
    const layer1Leaves = layer1.filter(
      (id) => (neighbors.get(id)?.size ?? 0) === 1,
    );
    const leftCount = Math.min(
      layer1Leaves.length,
      Math.floor(layer1.length / 2),
    );
    if (leftCount > 0) {
      const leftSet = new Set(layer1Leaves.slice(0, leftCount));
      layers.set(
        -1,
        layer1.filter((id) => leftSet.has(id)),
      );
      layers.set(
        1,
        layer1.filter((id) => !leftSet.has(id)),
      );
      sortedLayers.unshift(-1);
    }
  }

  for (const layer of sortedLayers) {
    const ids = layers.get(layer) ?? [];
    if (ids.length === 0) continue;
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

  // Deterministic bounding-box force relaxation: keeps linked cards close
  // enough to read comfortably while preventing overlap and long-range sprawl.
  const iterations = 80;
  for (let step = 0; step < iterations; step += 1) {
    const cooling = 1 - step / iterations;
    const forceX = new Map<string, number>();
    const forceY = new Map<string, number>();
    let sumCx = 0;
    let sumCy = 0;
    for (const id of componentIds) {
      forceX.set(id, 0);
      forceY.set(id, 0);
      const size = sizes[id] ?? { width: cardWidth, height: 160 };
      const extra = (selfLinkCount.get(id) ?? 0) > 0 ? SELF_LOOP_MARGIN : 0;
      sumCx += (posX.get(id) ?? 0) + (size.width + extra) / 2;
      sumCy += (posY.get(id) ?? 0) + size.height / 2;
    }
    const centroidX = sumCx / componentIds.length;
    const centroidY = sumCy / componentIds.length;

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
        if (dx === 0 && dy === 0) {
          dx = 1;
          dy = 0.5;
        }
        const dist = Math.hypot(dx, dy) || 1;
        const ux = dx / dist;
        const uy = dy / dist;

        const reqX =
          (sizeA.width + extraRightA + sizeB.width + extraRightB) / 2 +
          horizontalGap;
        const reqY = (sizeA.height + sizeB.height) / 2 + verticalGap;
        const overlapX = reqX - Math.abs(dx);
        const overlapY = reqY - Math.abs(dy);
        const gapX = Math.max(0, Math.abs(dx) - reqX);
        const gapY = Math.max(0, Math.abs(dy) - reqY);
        const clearDist = Math.hypot(gapX, gapY);

        let fx = 0;
        let fy = 0;

        // Resolve padded bounding-box encroachment directly along the shortest exit.
        if (overlapX > 0 && overlapY > 0) {
          if (overlapX <= overlapY) {
            fx += (dx >= 0 ? -1 : 1) * overlapX * 0.5;
          } else {
            fy += (dy >= 0 ? -1 : 1) * overlapY * 0.5;
          }
        } else if (clearDist < 32) {
          // Local breathing room only; zero long-range repulsion across the graph.
          const nudge = (32 - clearDist) * 0.03;
          fx -= ux * nudge;
          fy -= uy * nudge;
        }

        // Spring attraction along edges keeps linked cards comfortably close.
        if (neighbors.get(idA)?.has(idB)) {
          if (gapX > 0) {
            fx += (dx >= 0 ? 1 : -1) * gapX * 0.22;
          }
          if (gapY > 0) {
            fy += (dy >= 0 ? 1 : -1) * gapY * 0.22;
          }
          if (Math.abs(dx) >= reqX * 0.8 && Math.abs(dy) > 8) {
            fy += dy * 0.035;
          }
        }

        forceX.set(idA, (forceX.get(idA) ?? 0) + fx);
        forceY.set(idA, (forceY.get(idA) ?? 0) + fy);
        forceX.set(idB, (forceX.get(idB) ?? 0) - fx);
        forceY.set(idB, (forceY.get(idB) ?? 0) - fy);
      }

      // Gentle gravity toward the component centroid keeps branches compact.
      forceX.set(idA, (forceX.get(idA) ?? 0) + (centroidX - cxA) * 0.015);
      forceY.set(idA, (forceY.get(idA) ?? 0) + (centroidY - cyA) * 0.015);
    }

    const maxStep = 28 * (0.2 + 0.8 * cooling);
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

function orderColumnByBarycenter(
  ids: readonly string[],
  neighborList: (id: string) => readonly string[],
  positionIndex: ReadonlyMap<string, number>,
  indexById: ReadonlyMap<string, number>,
): string[] {
  const scored = ids.map((id, currentIdx) => {
    const linked = neighborList(id);
    let sum = 0;
    let count = 0;
    for (const other of linked) {
      const idx = positionIndex.get(other);
      if (idx !== undefined) {
        sum += idx;
        count += 1;
      }
    }
    return {
      id,
      score: count > 0 ? sum / count : currentIdx,
      tie: indexById.get(id) ?? 0,
    };
  });
  scored.sort((a, b) =>
    a.score !== b.score ? a.score - b.score : a.tie - b.tie,
  );
  return scored.map((entry) => entry.id);
}

function packColumnTowardsTargets(
  ids: readonly string[],
  targets: ReadonlyMap<string, number>,
  sizes: Readonly<Record<string, GraphSize>>,
  verticalGap: number,
): Map<string, number> {
  const yById = new Map<string, number>();
  if (ids.length === 0) return yById;

  // Place each card near its desired center while preventing overlaps top-down.
  let cursor = Number.NEGATIVE_INFINITY;
  for (const id of ids) {
    const h = sizes[id]?.height ?? 160;
    const desiredCenter = targets.get(id);
    const desiredTop =
      desiredCenter !== undefined
        ? desiredCenter - h / 2
        : Number.isFinite(cursor)
          ? cursor
          : 0;
    const top = Number.isFinite(cursor)
      ? Math.max(cursor, desiredTop)
      : desiredTop;
    yById.set(id, top);
    cursor = top + h + verticalGap;
  }

  // Re-center the packed block around the mean desired shift when possible.
  let shiftSum = 0;
  let shiftCount = 0;
  for (const id of ids) {
    const desiredCenter = targets.get(id);
    const top = yById.get(id);
    if (desiredCenter !== undefined && top !== undefined) {
      const h = sizes[id]?.height ?? 160;
      shiftSum += desiredCenter - (top + h / 2);
      shiftCount += 1;
    }
  }
  if (shiftCount > 0) {
    const shift = shiftSum / shiftCount;
    for (const id of ids) {
      yById.set(id, (yById.get(id) ?? 0) + shift);
    }
  }
  return yById;
}

function componentSpan(
  positions: Readonly<Record<string, GraphPoint>>,
  componentIds: readonly string[],
  selfLinkCount: ReadonlyMap<string, number>,
  sizes: Readonly<Record<string, GraphSize>>,
  cardWidth: number,
): GraphSize {
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const id of componentIds) {
    const p = positions[id] ?? { x: 0, y: 0 };
    const s = sizes[id] ?? { width: cardWidth, height: 160 };
    const selfExtra = (selfLinkCount.get(id) ?? 0) > 0 ? SELF_LOOP_MARGIN : 0;
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x + s.width + selfExtra);
    maxY = Math.max(maxY, p.y + s.height);
  }
  return {
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

function buildWrappedLeafResult(
  columns: readonly (readonly string[])[],
  maxRank: number,
  colX: readonly number[],
  basePosY: ReadonlyMap<string, number>,
  dagOut: ReadonlyMap<string, readonly string[]>,
  sizes: Readonly<Record<string, GraphSize>>,
  cardWidth: number,
  horizontalGap: number,
  verticalGap: number,
  subCols: number,
): Record<string, GraphPoint> {
  const leafIds = columns[maxRank] ?? [];
  const subColGap = Math.max(44, Math.round(horizontalGap * 0.55));
  const perSubCol = Math.ceil(leafIds.length / subCols);
  const posX = new Map<string, number>();
  const posY = new Map<string, number>(basePosY);

  for (let r = 0; r < maxRank; r += 1) {
    const x = colX[r] ?? 0;
    for (const id of columns[r] ?? []) {
      posX.set(id, x);
    }
  }

  // Compute the vertical center of earlier ranks so wrapped leaf sub-columns align nicely.
  let prevMinY = Number.POSITIVE_INFINITY;
  let prevMaxY = Number.NEGATIVE_INFINITY;
  for (let r = 0; r < maxRank; r += 1) {
    for (const id of columns[r] ?? []) {
      const y = posY.get(id) ?? 0;
      const h = sizes[id]?.height ?? 160;
      prevMinY = Math.min(prevMinY, y);
      prevMaxY = Math.max(prevMaxY, y + h);
    }
  }
  const anchorCenterY =
    Number.isFinite(prevMinY) && Number.isFinite(prevMaxY)
      ? (prevMinY + prevMaxY) / 2
      : 0;

  const baseLeafX = colX[maxRank] ?? 0;
  for (let sc = 0; sc < subCols; sc += 1) {
    const slice = leafIds.slice(sc * perSubCol, (sc + 1) * perSubCol);
    if (slice.length === 0) continue;
    const totalH = slice.reduce(
      (sum, id) => sum + (sizes[id]?.height ?? 160) + verticalGap,
      -verticalGap,
    );
    const x = baseLeafX + sc * (cardWidth + subColGap);
    let y = anchorCenterY - totalH / 2;
    for (const id of slice) {
      const h = sizes[id]?.height ?? 160;
      posX.set(id, x);
      posY.set(id, y);
      y += h + verticalGap;
    }
  }

  // Gently re-center parent columns toward their wrapped children.
  const centerOf = (id: string) =>
    (posY.get(id) ?? 0) + (sizes[id]?.height ?? 160) / 2;
  for (let r = maxRank - 1; r >= 0; r -= 1) {
    const col = columns[r] ?? [];
    const targets = new Map<string, number>();
    for (const id of col) {
      const children = dagOut.get(id) ?? [];
      if (children.length > 0) {
        const avg =
          children.reduce((sum, c) => sum + centerOf(c), 0) / children.length;
        targets.set(id, avg);
      }
    }
    const packed = packColumnTowardsTargets(col, targets, sizes, verticalGap);
    for (const [id, y] of packed) posY.set(id, y);
  }

  let minY = Number.POSITIVE_INFINITY;
  for (const col of columns) {
    for (const id of col) {
      minY = Math.min(minY, posY.get(id) ?? 0);
    }
  }
  const result: Record<string, GraphPoint> = {};
  for (const col of columns) {
    for (const id of col) {
      result[id] = {
        x: Math.round(posX.get(id) ?? 0),
        y: Math.round((posY.get(id) ?? 0) - minY),
      };
    }
  }
  return result;
}

function layoutLayeredComponent(
  componentIds: readonly string[],
  indexById: ReadonlyMap<string, number>,
  outEdges: ReadonlyMap<string, ReadonlySet<string>>,
  inEdges: ReadonlyMap<string, ReadonlySet<string>>,
  selfLinkCount: ReadonlyMap<string, number>,
  sizes: Readonly<Record<string, GraphSize>>,
  cardWidth: number,
  horizontalGap: number,
  verticalGap: number,
  viewport: GraphSize | undefined,
): Record<string, GraphPoint> {
  if (componentIds.length === 1) {
    const only = componentIds[0];
    return only === undefined ? {} : { [only]: { x: 0, y: 0 } };
  }

  const compSet = new Set(componentIds);
  const remaining = new Set(componentIds);
  const inDeg = new Map<string, number>();
  for (const id of componentIds) {
    let deg = 0;
    for (const src of inEdges.get(id) ?? []) {
      if (compSet.has(src)) deg += 1;
    }
    inDeg.set(id, deg);
  }

  // Deterministic topological peel; breaks any cycle by picking the lowest in-degree node.
  const topoOrder: string[] = [];
  while (remaining.size > 0) {
    let bestId: string | null = null;
    let bestDeg = Number.POSITIVE_INFINITY;
    let bestIndex = Number.POSITIVE_INFINITY;
    for (const id of remaining) {
      const deg = inDeg.get(id) ?? 0;
      const idx = indexById.get(id) ?? 0;
      if (deg < bestDeg || (deg === bestDeg && idx < bestIndex)) {
        bestId = id;
        bestDeg = deg;
        bestIndex = idx;
      }
    }
    if (bestId === null) break;
    remaining.delete(bestId);
    topoOrder.push(bestId);
    for (const next of outEdges.get(bestId) ?? []) {
      if (remaining.has(next)) {
        inDeg.set(next, Math.max(0, (inDeg.get(next) ?? 0) - 1));
      }
    }
  }

  const topoIndex = new Map<string, number>();
  for (let i = 0; i < topoOrder.length; i += 1) {
    const id = topoOrder[i];
    if (id !== undefined) topoIndex.set(id, i);
  }

  // Keep forward DAG edges and compute longest-path rank from roots.
  const dagOut = new Map<string, string[]>();
  const dagIn = new Map<string, string[]>();
  const rankById = new Map<string, number>();
  for (const id of topoOrder) {
    dagOut.set(id, []);
    dagIn.set(id, []);
    rankById.set(id, 0);
  }
  for (const u of topoOrder) {
    const uIdx = topoIndex.get(u) ?? 0;
    const uRank = rankById.get(u) ?? 0;
    for (const v of outEdges.get(u) ?? []) {
      if (!compSet.has(v)) continue;
      if ((topoIndex.get(v) ?? 0) > uIdx) {
        dagOut.get(u)?.push(v);
        dagIn.get(v)?.push(u);
        const prev = rankById.get(v) ?? 0;
        if (uRank + 1 > prev) {
          rankById.set(v, uRank + 1);
        }
      }
    }
  }

  let maxRank = 0;
  for (const rank of rankById.values()) {
    if (rank > maxRank) maxRank = rank;
  }

  const columns: string[][] = Array.from({ length: maxRank + 1 }, () => []);
  for (const id of componentIds) {
    const rank = rankById.get(id) ?? 0;
    columns[rank]?.push(id);
  }
  for (const col of columns) {
    col.sort((a, b) => (indexById.get(a) ?? 0) - (indexById.get(b) ?? 0));
  }

  // Crossing minimization: 3 left-to-right and right-to-left barycenter sweeps.
  const indexInColumns = () => {
    const pos = new Map<string, number>();
    for (const col of columns) {
      for (let i = 0; i < col.length; i += 1) {
        const id = col[i];
        if (id !== undefined) pos.set(id, i);
      }
    }
    return pos;
  };
  for (let sweep = 0; sweep < 3; sweep += 1) {
    for (let r = 1; r <= maxRank; r += 1) {
      const pos = indexInColumns();
      columns[r] = orderColumnByBarycenter(
        columns[r] ?? [],
        (id) => dagIn.get(id) ?? [],
        pos,
        indexById,
      );
    }
    for (let r = maxRank - 1; r >= 0; r -= 1) {
      const pos = indexInColumns();
      columns[r] = orderColumnByBarycenter(
        columns[r] ?? [],
        (id) => dagOut.get(id) ?? [],
        pos,
        indexById,
      );
    }
  }

  const colX: number[] = [];
  let cursorX = 0;
  for (let r = 0; r <= maxRank; r += 1) {
    colX.push(cursorX);
    const hasSelfLoop = (columns[r] ?? []).some(
      (id) => (selfLinkCount.get(id) ?? 0) > 0,
    );
    cursorX += cardWidth + (hasSelfLoop ? SELF_LOOP_MARGIN : 0) + horizontalGap;
  }

  // Initial vertically centered stack per column.
  const posY = new Map<string, number>();
  for (const col of columns) {
    if (col.length === 0) continue;
    const totalHeight = col.reduce(
      (sum, id) => sum + (sizes[id]?.height ?? 160) + verticalGap,
      -verticalGap,
    );
    let y = -totalHeight / 2;
    for (const id of col) {
      const h = sizes[id]?.height ?? 160;
      posY.set(id, y);
      y += h + verticalGap;
    }
  }

  const centerOf = (id: string) =>
    (posY.get(id) ?? 0) + (sizes[id]?.height ?? 160) / 2;

  // Align children toward parent midpoints, then parents toward child midpoints.
  for (let r = 1; r <= maxRank; r += 1) {
    const col = columns[r] ?? [];
    const targets = new Map<string, number>();
    for (const id of col) {
      const parents = dagIn.get(id) ?? [];
      if (parents.length > 0) {
        const avg =
          parents.reduce((sum, p) => sum + centerOf(p), 0) / parents.length;
        targets.set(id, avg);
      }
    }
    const packed = packColumnTowardsTargets(col, targets, sizes, verticalGap);
    for (const [id, y] of packed) posY.set(id, y);
  }
  for (let r = maxRank - 1; r >= 0; r -= 1) {
    const col = columns[r] ?? [];
    const targets = new Map<string, number>();
    for (const id of col) {
      const children = dagOut.get(id) ?? [];
      if (children.length > 0) {
        const avg =
          children.reduce((sum, c) => sum + centerOf(c), 0) / children.length;
        targets.set(id, avg);
      }
    }
    const packed = packColumnTowardsTargets(col, targets, sizes, verticalGap);
    for (const [id, y] of packed) posY.set(id, y);
  }

  let minY = Number.POSITIVE_INFINITY;
  for (const id of componentIds) {
    minY = Math.min(minY, posY.get(id) ?? 0);
  }

  const baseResult: Record<string, GraphPoint> = {};
  for (let r = 0; r <= maxRank; r += 1) {
    const x = Math.round(colX[r] ?? 0);
    for (const id of columns[r] ?? []) {
      baseResult[id] = {
        x,
        y: Math.round((posY.get(id) ?? 0) - minY),
      };
    }
  }

  // When a wide viewport faces a tall rightmost leaf column, split the leaf
  // column into balanced sub-columns if doing so meaningfully increases fit scale.
  const leafCount = columns[maxRank]?.length ?? 0;
  if (
    viewport &&
    viewport.width > 0 &&
    viewport.height > 0 &&
    maxRank >= 1 &&
    leafCount >= 4
  ) {
    const baseSpan = componentSpan(
      baseResult,
      componentIds,
      selfLinkCount,
      sizes,
      cardWidth,
    );
    const baseScale = Math.min(
      viewport.width / baseSpan.width,
      viewport.height / baseSpan.height,
    );
    let bestResult = baseResult;
    let bestScale = baseScale * 1.12;
    const maxSubCols = Math.min(4, Math.ceil(leafCount / 2));
    for (let subCols = 2; subCols <= maxSubCols; subCols += 1) {
      const candidate = buildWrappedLeafResult(
        columns,
        maxRank,
        colX,
        posY,
        dagOut,
        sizes,
        cardWidth,
        horizontalGap,
        verticalGap,
        subCols,
      );
      const span = componentSpan(
        candidate,
        componentIds,
        selfLinkCount,
        sizes,
        cardWidth,
      );
      const scale = Math.min(
        viewport.width / span.width,
        viewport.height / span.height,
      );
      if (scale > bestScale) {
        bestScale = scale;
        bestResult = candidate;
      }
    }
    return bestResult;
  }

  return baseResult;
}

interface PlacedComponent {
  readonly ids: readonly string[];
  readonly local: Readonly<Record<string, GraphPoint>>;
  readonly width: number;
  readonly height: number;
}

function packForViewport(
  placed: readonly PlacedComponent[],
  isolated: readonly string[],
  sizes: Readonly<Record<string, GraphSize>>,
  cardWidth: number,
  padding: number,
  componentGapX: number,
  componentGapY: number,
  viewport: GraphSize,
): Record<string, GraphPoint> {
  const isoGapX = 28;
  const isoGapY = 28;
  const vw = Math.max(1, viewport.width);
  const vh = Math.max(1, viewport.height);
  const targetAspect = vw / vh;

  const evalCandidate = (rowBudget: number, forcedIsoCols?: number) => {
    const pos: Record<string, GraphPoint> = {};
    let cursorX = padding;
    let cursorY = padding;
    let rowHeight = 0;
    let maxRight = padding;
    let maxBottom = padding;

    for (const comp of placed) {
      if (cursorX > padding && cursorX + comp.width > padding + rowBudget) {
        cursorX = padding;
        cursorY += rowHeight + componentGapY;
        rowHeight = 0;
      }
      for (const id of comp.ids) {
        const p = comp.local[id] ?? { x: 0, y: 0 };
        pos[id] = { x: cursorX + p.x, y: cursorY + p.y };
      }
      maxRight = Math.max(maxRight, cursorX + comp.width);
      maxBottom = Math.max(maxBottom, cursorY + comp.height);
      cursorX += comp.width + componentGapX;
      rowHeight = Math.max(rowHeight, comp.height);
    }

    if (isolated.length > 0) {
      const startY =
        placed.length > 0 ? cursorY + rowHeight + componentGapY : padding;
      const budgetW = Math.max(maxRight - padding, rowBudget);
      const isoCols =
        forcedIsoCols ??
        Math.max(
          1,
          Math.min(
            isolated.length,
            Math.floor((budgetW + isoGapX) / (cardWidth + isoGapX)),
          ),
        );
      let rowTop = startY;
      for (let index = 0; index < isolated.length; index += isoCols) {
        const slice = isolated.slice(index, index + isoCols);
        let sliceHeight = 0;
        for (let col = 0; col < slice.length; col += 1) {
          const id = slice[col];
          if (id === undefined) continue;
          const x = padding + col * (cardWidth + isoGapX);
          const h = sizes[id]?.height ?? 160;
          pos[id] = { x, y: rowTop };
          maxRight = Math.max(maxRight, x + cardWidth);
          maxBottom = Math.max(maxBottom, rowTop + h);
          sliceHeight = Math.max(sliceHeight, h);
        }
        rowTop += sliceHeight + isoGapY;
      }
    }

    const totalW = Math.max(1, maxRight + padding);
    const totalH = Math.max(1, maxBottom + padding);
    const fitScale = Math.min(vw / totalW, vh / totalH);
    const aspectPenalty = Math.abs(totalW / totalH - targetAspect) * 0.002;
    return { pos, score: fitScale - aspectPenalty };
  };

  if (placed.length === 0 && isolated.length > 0) {
    let best = evalCandidate(cardWidth, 1);
    const maxCols = Math.min(isolated.length, 10);
    for (let cols = 2; cols <= maxCols; cols += 1) {
      const cand = evalCandidate(cols * (cardWidth + isoGapX), cols);
      if (cand.score > best.score) best = cand;
    }
    return best.pos;
  }

  const budgets = new Set<number>();
  let maxCompW = cardWidth;
  let sumCompW = 0;
  let totalArea = 0;
  for (let i = 0; i < placed.length; i += 1) {
    const comp = placed[i];
    if (!comp) continue;
    maxCompW = Math.max(maxCompW, comp.width);
    sumCompW += comp.width + (i > 0 ? componentGapX : 0);
    totalArea += (comp.width + componentGapX) * (comp.height + componentGapY);
    budgets.add(sumCompW);
  }
  budgets.add(maxCompW);
  for (const id of isolated) {
    totalArea += (cardWidth + isoGapX) * ((sizes[id]?.height ?? 160) + isoGapY);
  }
  const idealW = Math.sqrt(Math.max(1, totalArea) * targetAspect);
  for (const factor of [0.7, 0.85, 1.0, 1.15, 1.35, 1.6]) {
    budgets.add(Math.max(maxCompW, Math.round(idealW * factor)));
  }

  let best = evalCandidate(maxCompW);
  for (const budget of budgets) {
    const cand = evalCandidate(budget);
    if (cand.score > best.score) best = cand;
  }
  return best.pos;
}

interface FocusLink {
  readonly other: string;
  readonly ownAnchor: (metrics: CardGraphMeasuredMetrics) => number;
  readonly otherAnchor: (metrics: CardGraphMeasuredMetrics) => number;
}

interface FocusSlot {
  readonly id: string;
  readonly target: number;
  readonly weight: number;
  readonly height: number;
}

/** Weighted isotonic placement: keep the order, keep the gaps, stay near each target. */
function placeColumnSlots(
  slots: readonly FocusSlot[],
  gap: number,
): Record<string, number> {
  const offsets: number[] = [];
  let offset = 0;
  for (const slot of slots) {
    offsets.push(offset);
    offset += slot.height + gap;
  }
  const blocks: { weight: number; sum: number; count: number }[] = [];
  slots.forEach((slot, index) => {
    blocks.push({
      weight: slot.weight,
      sum: slot.weight * (slot.target - (offsets[index] ?? 0)),
      count: 1,
    });
    for (;;) {
      const last = blocks.at(-1);
      const previous = blocks.at(-2);
      if (
        !last ||
        !previous ||
        previous.sum / previous.weight <= last.sum / last.weight
      ) {
        break;
      }
      blocks.pop();
      blocks.pop();
      blocks.push({
        weight: previous.weight + last.weight,
        sum: previous.sum + last.sum,
        count: previous.count + last.count,
      });
    }
  });
  const tops: Record<string, number> = {};
  let index = 0;
  for (const block of blocks) {
    const level = block.sum / block.weight;
    for (let step = 0; step < block.count; step += 1) {
      const slot = slots[index];
      if (slot) tops[slot.id] = level + (offsets[index] ?? 0);
      index += 1;
    }
  }
  return tops;
}

/**
 * Lay out a neighborhood around focus cards: sources go left of the card they
 * link to and targets go right. Each card sits level with the rows it links
 * to, so links stay short and rarely cross.
 */
function layoutFocusGraph(
  nodeIds: readonly string[],
  edges: readonly CardGraphLayoutEdge[],
  metrics: Readonly<Record<string, CardGraphMeasuredMetrics>>,
  focusIds: readonly string[],
  selfLinkCount: ReadonlyMap<string, number>,
  cardWidth: number,
  verticalGap: number,
): Record<string, GraphPoint> {
  const idSet = new Set(nodeIds);
  const outgoing = new Map<string, FocusLink[]>();
  const incoming = new Map<string, FocusLink[]>();
  for (const id of nodeIds) {
    outgoing.set(id, []);
    incoming.set(id, []);
  }
  for (const edge of edges) {
    const { sourceNodeId: source, targetNodeId: target } = edge;
    if (source === target || !idSet.has(source) || !idSet.has(target)) {
      continue;
    }
    const sourceAnchor = (m: CardGraphMeasuredMetrics) =>
      resolveAnchorY(edge.sourceItemId, m);
    const targetAnchor = (m: CardGraphMeasuredMetrics) =>
      resolveAnchorY(edge.targetItemId, m);
    outgoing.get(source)?.push({
      other: target,
      ownAnchor: sourceAnchor,
      otherAnchor: targetAnchor,
    });
    incoming.get(target)?.push({
      other: source,
      ownAnchor: targetAnchor,
      otherAnchor: sourceAnchor,
    });
  }

  const column = new Map<string, number>();
  const roots = [...focusIds.filter((id) => idSet.has(id)), ...nodeIds];
  for (const root of roots) {
    if (column.has(root)) continue;
    column.set(root, 0);
    const queue = [root];
    for (const current of queue) {
      const at = column.get(current) ?? 0;
      for (const link of outgoing.get(current) ?? []) {
        if (column.has(link.other)) continue;
        column.set(link.other, at + 1);
        queue.push(link.other);
      }
      for (const link of incoming.get(current) ?? []) {
        if (column.has(link.other)) continue;
        column.set(link.other, at - 1);
        queue.push(link.other);
      }
    }
  }

  const columns = new Map<number, string[]>();
  for (const id of nodeIds) {
    const at = column.get(id) ?? 0;
    const list = columns.get(at) ?? [];
    list.push(id);
    columns.set(at, list);
  }
  const keys = [...columns.keys()].sort((a, b) => a - b);
  const primary = focusIds.find((id) => idSet.has(id));
  const center = primary === undefined ? 0 : (column.get(primary) ?? 0);
  const sweep = keys.toSorted(
    (a, b) => Math.abs(a - center) - Math.abs(b - center) || b - a,
  );
  const focusRank = new Map(focusIds.map((id, index) => [id, index]));
  const metricsOf = (id: string) =>
    metrics[id] ?? { height: 160, headerAnchorY: 80, itemAnchorY: {} };

  const tops: Record<string, number> = {};
  for (let pass = 0; pass < 3; pass += 1) {
    for (const key of sweep) {
      const ids = columns.get(key) ?? [];
      const slots: FocusSlot[] = [];
      for (const id of ids) {
        const own = metricsOf(id);
        let sum = 0;
        let count = 0;
        for (const link of [
          ...(outgoing.get(id) ?? []),
          ...(incoming.get(id) ?? []),
        ]) {
          const otherTop = tops[link.other];
          if (otherTop === undefined || column.get(link.other) === key) {
            continue;
          }
          sum +=
            otherTop +
            link.otherAnchor(metricsOf(link.other)) -
            link.ownAnchor(own);
          count += 1;
        }
        const isPrimary = id === primary;
        const target = isPrimary
          ? 0
          : count > 0
            ? sum / count
            : (tops[id] ?? Number.NaN);
        slots.push({
          id,
          target,
          weight: isPrimary ? 1_000 : Math.max(1, count),
          height: own.height,
        });
      }
      const known = slots.filter((slot) => Number.isFinite(slot.target));
      const unknown = slots
        .filter((slot) => !Number.isFinite(slot.target))
        .sort(
          (a, b) =>
            (focusRank.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
            (focusRank.get(b.id) ?? Number.MAX_SAFE_INTEGER),
        );
      known.sort((a, b) => a.target - b.target);
      let tail = known.reduce(
        (bottom, slot) => Math.max(bottom, slot.target + slot.height),
        Number.NEGATIVE_INFINITY,
      );
      if (!Number.isFinite(tail)) tail = 0;
      const ordered = [
        ...known,
        ...unknown.map((slot) => {
          const placed = { ...slot, target: tail + verticalGap, weight: 1 };
          tail = placed.target + slot.height;
          return placed;
        }),
      ];
      Object.assign(tops, placeColumnSlots(ordered, verticalGap));
    }
  }

  const xByColumn = new Map<number, number>();
  let cursorX = 0;
  keys.forEach((key, index) => {
    xByColumn.set(key, cursorX);
    const next = keys[index + 1];
    if (next === undefined) return;
    let links = 0;
    for (const edge of edges) {
      const a = column.get(edge.sourceNodeId);
      const b = column.get(edge.targetNodeId);
      if ((a === key && b === next) || (a === next && b === key)) links += 1;
    }
    const ids = columns.get(key) ?? [];
    const loops = ids.some((id) => (selfLinkCount.get(id) ?? 0) > 0);
    cursorX +=
      cardWidth +
      Math.min(300, 156 + links * 14) +
      (loops ? SELF_LOOP_MARGIN : 0);
  });

  const positions: Record<string, GraphPoint> = {};
  for (const id of nodeIds) {
    positions[id] = {
      x: xByColumn.get(column.get(id) ?? 0) ?? 0,
      y: tops[id] ?? 0,
    };
  }
  return positions;
}

/** Compute deterministic, collision-free positions for a general graph of rich cards. */
export function layoutCardGraph(
  nodes: readonly CardGraphLayoutNode[],
  edges: readonly CardGraphLayoutEdge[],
  options: CardGraphLayoutOptions = {},
): CardGraphLayoutResult {
  const layoutMode: CardGraphLayoutMode = options.layout ?? "force";
  const cardWidth = options.cardWidth ?? CARD_GRAPH_DEFAULT_WIDTH;
  const padding = options.padding ?? 48;
  const horizontalGap =
    options.horizontalGap ?? (layoutMode === "layered" ? 96 : 72);
  const verticalGap = options.verticalGap ?? 36;
  const viewport =
    options.viewport &&
    options.viewport.width > 0 &&
    options.viewport.height > 0
      ? options.viewport
      : undefined;

  const seen = new Set<string>();
  const sizes: Record<string, GraphSize> = {};
  const nodeIds: string[] = [];
  const indexById = new Map<string, number>();
  for (const node of nodes) {
    if (seen.has(node.id)) {
      throw new Error(`Duplicate card graph node ID "${node.id}".`);
    }
    seen.add(node.id);
    indexById.set(node.id, nodeIds.length);
    nodeIds.push(node.id);
    const metrics = estimateCardGraphMetrics(node, cardWidth);
    sizes[node.id] = { width: cardWidth, height: metrics.height };
  }

  if (nodes.length === 0) {
    return { width: 640, height: 400, positions: {}, sizes: {} };
  }

  const { neighbors, outEdges, inEdges, selfLinkCount } = buildAdjacency(
    nodeIds,
    edges,
  );
  if (layoutMode === "focus") {
    const metrics: Record<string, CardGraphMeasuredMetrics> = {};
    for (const node of nodes) {
      metrics[node.id] =
        options.metrics?.[node.id] ?? estimateCardGraphMetrics(node, cardWidth);
    }
    const local = layoutFocusGraph(
      nodeIds,
      edges,
      metrics,
      options.focusNodeIds ?? [],
      selfLinkCount,
      cardWidth,
      verticalGap,
    );
    let minX = Number.POSITIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    for (const point of Object.values(local)) {
      minX = Math.min(minX, point.x);
      minY = Math.min(minY, point.y);
    }
    const positions: Record<string, GraphPoint> = {};
    let maxX = 640;
    let maxY = 400;
    for (const id of nodeIds) {
      const point = local[id] ?? { x: 0, y: 0 };
      const x = Math.round(point.x - minX + padding);
      const y = Math.round(point.y - minY + padding);
      positions[id] = { x, y };
      const height = metrics[id]?.height ?? 160;
      sizes[id] = { width: cardWidth, height };
      const selfExtra =
        (selfLinkCount.get(id) ?? 0) > 0 ? SELF_LOOP_MARGIN + 32 : 0;
      maxX = Math.max(maxX, x + cardWidth + selfExtra + padding);
      maxY = Math.max(maxY, y + height + padding);
    }
    return {
      width: Math.ceil(maxX),
      height: Math.ceil(maxY),
      positions,
      sizes,
    };
  }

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
  if (layoutMode === "force") {
    connected.sort((a, b) => b.length - a.length);
  }

  const componentGapX = 72;
  const componentGapY = 56;

  const placed: PlacedComponent[] = connected.map((comp) => {
    const local =
      layoutMode === "layered"
        ? layoutLayeredComponent(
            comp,
            indexById,
            outEdges,
            inEdges,
            selfLinkCount,
            sizes,
            cardWidth,
            horizontalGap,
            verticalGap,
            viewport,
          )
        : layoutConnectedComponent(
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
    return { ids: comp, local, width: compWidth, height: compHeight };
  });

  let positions: Record<string, GraphPoint> = {};
  if (viewport) {
    positions = packForViewport(
      placed,
      isolated,
      sizes,
      cardWidth,
      padding,
      componentGapX,
      componentGapY,
      viewport,
    );
  } else {
    const maxRowWidth = Math.max(
      1120,
      Math.round(Math.sqrt(nodes.length) * (cardWidth + horizontalGap) * 1.25),
    );
    let cursorX = padding;
    let cursorY = padding;
    let rowHeight = 0;

    for (const comp of placed) {
      if (
        layoutMode === "layered" ||
        (cursorX > padding && cursorX + comp.width > maxRowWidth)
      ) {
        if (rowHeight > 0) {
          cursorX = padding;
          cursorY += rowHeight + componentGapY;
          rowHeight = 0;
        }
      }
      for (const id of comp.ids) {
        const p = comp.local[id] ?? { x: 0, y: 0 };
        positions[id] = { x: cursorX + p.x, y: cursorY + p.y };
      }
      if (layoutMode === "layered") {
        rowHeight = comp.height;
      } else {
        cursorX += comp.width + componentGapX;
        rowHeight = Math.max(rowHeight, comp.height);
      }
    }

    if (isolated.length > 0) {
      const startY =
        placed.length > 0 ? cursorY + rowHeight + componentGapY : padding;
      const cols = Math.max(
        2,
        Math.min(5, Math.ceil(Math.sqrt(isolated.length * 1.4))),
      );
      const isoGapX = 28;
      const isoGapY = 28;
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
