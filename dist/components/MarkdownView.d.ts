export interface MarkdownViewProps {
    /** Markdown text. The view never renders raw HTML. */
    readonly source: string;
    readonly className?: string;
}
/**
 * A small Markdown view with no dependencies: headings, paragraphs, nested
 * lists, quotes, code, rules, tables, links (inline, reference, and bare
 * URLs), bold, italic, and strikethrough. Links accept only http, https, a
 * root path, or a fragment.
 */
export declare function MarkdownView({ className, source }: MarkdownViewProps): import("react").JSX.Element;
//# sourceMappingURL=MarkdownView.d.ts.map