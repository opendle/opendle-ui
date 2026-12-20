export interface MarkdownViewProps {
    /** Markdown text. Only bare `<br>` / `<br />` tags become line breaks; all other raw HTML shows as text. */
    readonly source: string;
    readonly className?: string;
}
/**
 * A small Markdown view with no dependencies: headings, paragraphs, nested
 * lists, quotes, code, rules, tables, inline `<br>` line breaks, links
 * (inline, reference, and bare URLs), bold, italic, and strikethrough. Links
 * accept only http, https, a root path, or a fragment.
 */
export declare function MarkdownView({ className, source }: MarkdownViewProps): import("react").JSX.Element;
//# sourceMappingURL=MarkdownView.d.ts.map