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
export type CardGraphSelection = {
    readonly kind: "node";
    readonly nodeId: string;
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
    readonly fullPage?: boolean;
    readonly emptyTitle?: ReactNode;
    readonly emptyDescription?: ReactNode;
    readonly searchLabel?: string;
    readonly initialSelection?: CardGraphSelection | null;
    readonly selection?: CardGraphSelection | null;
    readonly onSelectionChange?: (selection: CardGraphSelection | null) => void;
    readonly onLinkClick?: (event: MouseEvent<HTMLAnchorElement>, target: CardGraphLinkTarget) => void;
    readonly toolbarLeading?: ReactNode;
    readonly toolbarActions?: ReactNode;
    readonly inspector?: ReactNode;
    readonly className?: string;
}
/** A reusable pannable, zoomable, draggable 2D graph of rich cards with nested sub-items and directed links. */
export declare function CardGraph({ "aria-label": ariaLabel, nodes, edges, cardWidth, layout, fullPage, emptyTitle, emptyDescription, searchLabel, initialSelection, selection: controlledSelection, onSelectionChange, onLinkClick, toolbarLeading, toolbarActions, inspector, className, }: CardGraphProps): import("react").JSX.Element;
//# sourceMappingURL=CardGraph.d.ts.map