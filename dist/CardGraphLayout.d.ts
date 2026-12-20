import type { GraphPoint, GraphSize } from "./GraphLayout.js";
export declare const CARD_GRAPH_DEFAULT_WIDTH = 208;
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
export declare function estimateCardGraphMetrics(node: CardGraphLayoutNode, cardWidth?: number): CardGraphMeasuredMetrics;
/** Compute deterministic, collision-free positions for a general graph of rich cards. */
export declare function layoutCardGraph(nodes: readonly CardGraphLayoutNode[], edges: readonly CardGraphLayoutEdge[], options?: CardGraphLayoutOptions): CardGraphLayoutResult;
/** Compute the SVG cubic Bézier path and label coordinates for one card-graph edge. */
export declare function cardGraphEdgeGeometry(edge: CardGraphLayoutEdge, positions: Readonly<Record<string, GraphPoint>>, metricsByNode: Readonly<Record<string, CardGraphMeasuredMetrics>>, cardWidth: number, parallelIndex: number, parallelCount: number): CardGraphEdgeGeometry | null;
//# sourceMappingURL=CardGraphLayout.d.ts.map