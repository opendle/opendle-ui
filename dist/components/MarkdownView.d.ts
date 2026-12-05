export interface MarkdownViewProps {
    /** Markdown text. The view never renders raw HTML. */
    readonly source: string;
    readonly className?: string;
}
/**
 * A small Markdown view with no dependencies: headings, paragraphs, lists,
 * quotes, code, rules, tables, links, bold and italic. Links accept only
 * http, https, a root path or a fragment.
 */
export declare function MarkdownView({ className, source }: MarkdownViewProps): import("react").JSX.Element;
//# sourceMappingURL=MarkdownView.d.ts.map