import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { Fragment } from "react";
function isSafeHref(raw) {
    const trimmed = raw.trim().toLowerCase();
    return (trimmed.startsWith("https://") ||
        trimmed.startsWith("http://") ||
        trimmed.startsWith("/") ||
        trimmed.startsWith("#"));
}
const INLINE_PATTERN = /(`[^`\n]+`)|(\[([^\]]+)\]\(([^)\s]+)\))|(\*\*([^*]+)\*\*|__([^_]+)__)|(\*([^*\n]+)\*|_([^_\n]+)_)/g;
function MarkdownInline({ text }) {
    const nodes = [];
    let lastIndex = 0;
    let partIdx = 0;
    for (const match of text.matchAll(INLINE_PATTERN)) {
        const idx = match.index;
        if (idx > lastIndex) {
            nodes.push(text.slice(lastIndex, idx));
        }
        const key = `in-${String(partIdx)}`;
        partIdx += 1;
        if (match[1]) {
            nodes.push(_jsx("code", { className: "od-markdown-code", children: match[1].slice(1, -1) }, key));
        }
        else if (match[2] && match[3] && match[4]) {
            const href = match[4];
            if (isSafeHref(href)) {
                nodes.push(_jsx("a", { href: href, rel: "noopener noreferrer", target: href.startsWith("http") ? "_blank" : undefined, children: match[3] }, key));
            }
            else {
                nodes.push(match[3]);
            }
        }
        else if (match[5]) {
            nodes.push(_jsx("strong", { children: match[6] ?? match[7] }, key));
        }
        else if (match[8]) {
            nodes.push(_jsx("em", { children: match[9] ?? match[10] }, key));
        }
        lastIndex = idx + match[0].length;
    }
    if (lastIndex < text.length) {
        nodes.push(text.slice(lastIndex));
    }
    return _jsx(_Fragment, { children: nodes });
}
function splitTableRow(line) {
    const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
    return trimmed.split("|").map((cell) => cell.trim());
}
function isTableLine(line) {
    return line.includes("|");
}
function isTableSeparator(line) {
    return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}
/**
 * A small Markdown view with no dependencies: headings, paragraphs, lists,
 * quotes, code, rules, tables, links, bold and italic. Links accept only
 * http, https, a root path or a fragment.
 */
export function MarkdownView({ className, source }) {
    const lines = source.replace(/\r\n/g, "\n").split("\n");
    const blocks = [];
    let i = 0;
    let blockKey = 0;
    while (i < lines.length) {
        const line = lines[i] ?? "";
        const trimmed = line.trim();
        if (!trimmed) {
            i += 1;
            continue;
        }
        const key = `b-${String(blockKey)}`;
        blockKey += 1;
        // Fenced code block
        if (trimmed.startsWith("```")) {
            const codeLines = [];
            i += 1;
            while (i < lines.length && !(lines[i] ?? "").trim().startsWith("```")) {
                codeLines.push(lines[i] ?? "");
                i += 1;
            }
            if (i < lines.length)
                i += 1;
            blocks.push(_jsx("pre", { className: "od-markdown-pre", children: _jsx("code", { children: codeLines.join("\n") }) }, key));
            continue;
        }
        // Horizontal rule
        if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
            blocks.push(_jsx("hr", { className: "od-markdown-hr" }, key));
            i += 1;
            continue;
        }
        // Heading
        const heading = /^(#{1,6})\s+(.+)$/.exec(trimmed);
        if (heading?.[1] && heading[2]) {
            const level = heading[1].length;
            const headingText = heading[2].trim();
            if (level <= 2) {
                blocks.push(_jsx("h3", { className: "od-markdown-h2", children: _jsx(MarkdownInline, { text: headingText }) }, key));
            }
            else if (level === 3) {
                blocks.push(_jsx("h4", { className: "od-markdown-h3", children: _jsx(MarkdownInline, { text: headingText }) }, key));
            }
            else {
                blocks.push(_jsx("h5", { className: "od-markdown-h4", children: _jsx(MarkdownInline, { text: headingText }) }, key));
            }
            i += 1;
            continue;
        }
        // Markdown table
        if (isTableLine(line) &&
            i + 1 < lines.length &&
            isTableSeparator(lines[i + 1] ?? "")) {
            const headers = splitTableRow(line);
            i += 2;
            const rows = [];
            while (i < lines.length && isTableLine(lines[i] ?? "")) {
                const rowLine = (lines[i] ?? "").trim();
                if (!rowLine)
                    break;
                rows.push(splitTableRow(rowLine));
                i += 1;
            }
            blocks.push(_jsx("div", { className: "od-markdown-table-wrap", children: _jsxs("table", { className: "od-markdown-table", children: [_jsx("thead", { children: _jsx("tr", { children: headers.map((cell, ci) => (_jsx("th", { children: _jsx(MarkdownInline, { text: cell }) }, `${key}-h-${String(ci)}`))) }) }), _jsx("tbody", { children: rows.map((row, ri) => (_jsx("tr", { children: row.map((cell, ci) => (_jsx("td", { children: _jsx(MarkdownInline, { text: cell }) }, `${key}-r-${String(ri)}-c-${String(ci)}`))) }, `${key}-r-${String(ri)}`))) })] }) }, key));
            continue;
        }
        // Blockquote
        if (trimmed.startsWith(">")) {
            const quoteLines = [];
            while (i < lines.length && (lines[i] ?? "").trim().startsWith(">")) {
                quoteLines.push((lines[i] ?? "").trim().replace(/^>\s?/, ""));
                i += 1;
            }
            blocks.push(_jsx("blockquote", { className: "od-markdown-quote", children: quoteLines.map((ql, qi) => (_jsxs(Fragment, { children: [qi > 0 ? _jsx("br", {}) : null, _jsx(MarkdownInline, { text: ql })] }, `${key}-q-${String(qi)}`))) }, key));
            continue;
        }
        // Unordered list
        if (/^[-*+]\s+/.test(trimmed)) {
            const items = [];
            while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i] ?? "")) {
                items.push((lines[i] ?? "").replace(/^\s*[-*+]\s+/, ""));
                i += 1;
            }
            blocks.push(_jsx("ul", { className: "od-markdown-list", children: items.map((item, idx) => (_jsx("li", { children: _jsx(MarkdownInline, { text: item }) }, `${key}-u-${String(idx)}`))) }, key));
            continue;
        }
        // Ordered list
        if (/^\d+\.\s+/.test(trimmed)) {
            const items = [];
            while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i] ?? "")) {
                items.push((lines[i] ?? "").replace(/^\s*\d+\.\s+/, ""));
                i += 1;
            }
            blocks.push(_jsx("ol", { className: "od-markdown-list", children: items.map((item, idx) => (_jsx("li", { children: _jsx(MarkdownInline, { text: item }) }, `${key}-o-${String(idx)}`))) }, key));
            continue;
        }
        // Paragraph
        const paraLines = [];
        while (i < lines.length) {
            const cur = lines[i] ?? "";
            const curTrim = cur.trim();
            if (!curTrim ||
                curTrim.startsWith("```") ||
                curTrim.startsWith(">") ||
                /^(#{1,6})\s+/.test(curTrim) ||
                /^[-*+]\s+/.test(curTrim) ||
                /^\d+\.\s+/.test(curTrim) ||
                /^(-{3,}|\*{3,}|_{3,})$/.test(curTrim)) {
                break;
            }
            paraLines.push(cur);
            i += 1;
        }
        blocks.push(_jsx("p", { className: "od-markdown-p", children: paraLines.map((pl, pi) => (_jsxs(Fragment, { children: [pi > 0 ? _jsx("br", {}) : null, _jsx(MarkdownInline, { text: pl })] }, `${key}-p-${String(pi)}`))) }, key));
    }
    return (_jsx("div", { className: className ? `od-markdown ${className}` : "od-markdown", children: blocks }));
}
//# sourceMappingURL=MarkdownView.js.map