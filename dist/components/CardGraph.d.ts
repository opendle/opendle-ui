import { type MouseEvent, type ReactNode } from "react";
import { type CardGraphLayoutMode } from "../CardGraphLayout.js";
import { type GraphNodeTone } from "./GraphWorkspace.js";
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
    /** Links to cards that the graph does not show, by side of the card. */
    readonly hiddenLinks?: CardGraphHiddenLinks;
}
/** `start` counts hidden incoming links and `end` counts hidden outgoing links. */
export interface CardGraphHiddenLinks {
    readonly start?: number;
    readonly end?: number;
}
export type CardGraphSide = keyof CardGraphHiddenLinks;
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
export type CardGraphSelection = {
    readonly kind: "node";
    readonly nodeId: string;
} | {
    readonly kind: "nodes";
    readonly nodeIds: readonly string[];
} | {
    readonly kind: "item";
    readonly nodeId: string;
    readonly itemId: string;
} | {
    readonly kind: "edge";
    readonly edgeId: string;
};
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
    /** Cards at the center of the `focus` layout. Keep the array stable. */
    readonly focusNodeIds?: readonly string[];
    readonly fullPage?: boolean;
    readonly emptyTitle?: ReactNode;
    readonly emptyDescription?: ReactNode;
    readonly searchLabel?: string;
    readonly initialSelection?: CardGraphSelection | null;
    readonly selection?: CardGraphSelection | null;
    readonly onSelectionChange?: (selection: CardGraphSelection | null) => void;
    readonly onLinkClick?: (event: MouseEvent<HTMLAnchorElement>, target: CardGraphLinkTarget) => void;
    /** A double click on a card calls this in place of a zoom. */
    readonly onNodeDoubleClick?: (nodeId: string) => void;
    /** Delete or Backspace calls this with the selected cards. */
    readonly onNodesDelete?: (nodeIds: readonly string[]) => void;
    /** Shows a handle on each side of a card that has `hiddenLinks`. */
    readonly onNodeExpand?: (nodeId: string, side: CardGraphSide) => void;
    readonly expandLabel?: (node: CardGraphNode, side: CardGraphSide, count: number) => string;
    readonly toolbarLeading?: ReactNode;
    readonly toolbarActions?: ReactNode;
    readonly inspector?: ReactNode;
    readonly className?: string;
}
/** A reusable pannable, zoomable, draggable 2D graph of rich cards with nested sub-items and directed links. */
export declare function CardGraph({ "aria-label": ariaLabel, nodes, edges, cardWidth, layout, focusNodeIds, fullPage, emptyTitle, emptyDescription, searchLabel, initialSelection, selection: controlledSelection, onSelectionChange, onLinkClick, onNodeDoubleClick, onNodesDelete, onNodeExpand, expandLabel, toolbarLeading, toolbarActions, inspector, className, }: CardGraphProps): import("react").JSX.Element;
//# sourceMappingURL=CardGraph.d.ts.map