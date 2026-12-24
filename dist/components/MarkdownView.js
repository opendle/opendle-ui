import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Fragment } from "react";
const MAX_INLINE_DEPTH = 16;
const MAX_BLOCK_DEPTH = 8;
const ESCAPABLE_PUNCTUATION = new Set("!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~".split(""));
const WORD_CHAR_RE = /[\p{L}\p{N}]/u;
const HEADING_RE = /^(#{1,6})\s+(.+?)(?:\s+#+)?\s*$/;
const HR_RE = /^(-{3,}|\*{3,}|_{3,})$/;
const UNORDERED_ITEM_RE = /^(\s*)[-*+]\s+(.*)$/;
const ORDERED_ITEM_RE = /^(\s*)\d+\.\s+(.*)$/;
const FENCE_OPEN_RE = /^(`{3,}|~{3,})/;
const LINK_DEF_RE = /^[ ]{0,3}\[([^\]]+)\]:[ \t]*(?:<([^>\n]+)>|(\S+))(?:[ \t]+(?:"([^"\n]*)"|'([^'\n]*)'|\(([^)\n]*)\)))?[ \t]*$/;
const AUTOLINK_RE = /^<(https?:\/\/[^\s<>]+)>/i;
const HTML_BR_RE = /^<br[ \t]*\/?>/i;
const BARE_URL_START_RE = /^https?:\/\//i;
const TRAILING_URL_PUNCT = new Set([".", ",", ":", ";", "!", "?", "*", "~"]);
const URL_BRACKET_OPENERS = new Map([
    [")", "("],
    ["]", "["],
]);
function isClosingFence(trimmed, fenceChar, fenceLen) {
    if (trimmed.length < fenceLen)
        return false;
    for (const ch of trimmed) {
        if (ch !== fenceChar)
            return false;
    }
    return true;
}
function isSafeHref(raw) {
    const trimmed = raw.trim().toLowerCase();
    if (!trimmed)
        return false;
    return (trimmed.startsWith("https://") ||
        trimmed.startsWith("http://") ||
        (trimmed.startsWith("/") && !trimmed.startsWith("//")) ||
        trimmed.startsWith("#"));
}
function isExternalHref(href) {
    return BARE_URL_START_RE.test(href.trim());
}
function normalizeRefLabel(label) {
    return label.trim().replace(/\s+/g, " ").toLowerCase();
}
function unescapeHref(raw) {
    let out = "";
    for (let i = 0; i < raw.length; i += 1) {
        const ch = raw[i] ?? "";
        const next = raw[i + 1];
        if (ch === "\\" && next !== undefined && ESCAPABLE_PUNCTUATION.has(next)) {
            out += next;
            i += 1;
        }
        else {
            out += ch;
        }
    }
    return out.trim();
}
function isWordChar(ch) {
    return ch !== undefined && WORD_CHAR_RE.test(ch);
}
function findClosingBackticks(text, start, tickLen) {
    let i = start;
    while (i < text.length) {
        if (text[i] === "`") {
            let run = 0;
            while (text[i + run] === "`")
                run += 1;
            if (run === tickLen)
                return i;
            i += run;
        }
        else {
            i += 1;
        }
    }
    return -1;
}
/** Find the closing `]` matching the `[` at `openIndex`, skipping code spans and escapes. */
function findMatchingBracket(text, openIndex) {
    let depth = 0;
    let i = openIndex;
    while (i < text.length) {
        const ch = text[i];
        if (ch === "\\" && i + 1 < text.length) {
            i += 2;
            continue;
        }
        if (ch === "`") {
            let run = 0;
            while (text[i + run] === "`")
                run += 1;
            const close = findClosingBackticks(text, i + run, run);
            if (close !== -1) {
                i = close + run;
                continue;
            }
            i += run;
            continue;
        }
        if (ch === "[") {
            depth += 1;
        }
        else if (ch === "]") {
            depth -= 1;
            if (depth === 0)
                return i;
        }
        i += 1;
    }
    return -1;
}
/** Parse `(url "optional title")` starting right after `(`. */
function parseLinkDestination(text, start) {
    let i = start;
    while (i < text.length && (text[i] === " " || text[i] === "\t"))
        i += 1;
    let href;
    if (text[i] === "<") {
        i += 1;
        const hrefStart = i;
        while (i < text.length && text[i] !== ">" && text[i] !== "\n") {
            if (text[i] === "\\" && i + 1 < text.length) {
                i += 2;
            }
            else {
                i += 1;
            }
        }
        if (text[i] !== ">")
            return null;
        href = unescapeHref(text.slice(hrefStart, i));
        i += 1;
    }
    else {
        const hrefStart = i;
        let parenDepth = 0;
        while (i < text.length) {
            const ch = text[i];
            if (ch === "\\" && i + 1 < text.length) {
                i += 2;
                continue;
            }
            if (ch === " " || ch === "\t" || ch === "\n")
                break;
            if (ch === "(") {
                parenDepth += 1;
            }
            else if (ch === ")") {
                if (parenDepth === 0)
                    break;
                parenDepth -= 1;
            }
            i += 1;
        }
        href = unescapeHref(text.slice(hrefStart, i));
    }
    if (!href)
        return null;
    const afterHref = i;
    while (i < text.length && (text[i] === " " || text[i] === "\t"))
        i += 1;
    let title;
    const quote = text[i];
    if (i > afterHref && (quote === '"' || quote === "'" || quote === "(")) {
        const closeQuote = quote === "(" ? ")" : quote;
        i += 1;
        let titleBuf = "";
        while (i < text.length && text[i] !== closeQuote && text[i] !== "\n") {
            if (text[i] === "\\" && i + 1 < text.length) {
                titleBuf += text[i + 1] ?? "";
                i += 2;
            }
            else {
                titleBuf += text[i] ?? "";
                i += 1;
            }
        }
        if (text[i] !== closeQuote)
            return null;
        title = titleBuf;
        i += 1;
        while (i < text.length && (text[i] === " " || text[i] === "\t"))
            i += 1;
    }
    if (text[i] !== ")")
        return null;
    return title !== undefined
        ? { href, title, endIndex: i + 1 }
        : { href, endIndex: i + 1 };
}
/** Try to parse an inline or reference Markdown link starting at `[` (`pos`). */
function tryParseLink(text, pos, defs) {
    const closeBracket = findMatchingBracket(text, pos);
    if (closeBracket === -1)
        return null;
    const label = text.slice(pos + 1, closeBracket);
    if (!label)
        return null;
    const after = closeBracket + 1;
    if (text[after] === "(") {
        const dest = parseLinkDestination(text, after + 1);
        if (dest) {
            return {
                label,
                href: dest.href,
                ...(dest.title !== undefined ? { title: dest.title } : {}),
                endIndex: dest.endIndex,
            };
        }
    }
    if (text[after] === "[") {
        const refClose = text.indexOf("]", after + 1);
        if (refClose !== -1 && !text.slice(after + 1, refClose).includes("[")) {
            const refText = text.slice(after + 1, refClose);
            const def = defs.get(normalizeRefLabel(refText || label));
            if (def) {
                return {
                    label,
                    href: def.href,
                    ...(def.title !== undefined ? { title: def.title } : {}),
                    endIndex: refClose + 1,
                };
            }
        }
        return null;
    }
    const shortcutDef = defs.get(normalizeRefLabel(label));
    if (shortcutDef) {
        return {
            label,
            href: shortcutDef.href,
            ...(shortcutDef.title !== undefined ? { title: shortcutDef.title } : {}),
            endIndex: after,
        };
    }
    return null;
}
/** Trim trailing sentence punctuation and unmatched closing brackets from a bare URL. */
function scanBareUrl(text, start) {
    if (start > 0 && isWordChar(text[start - 1]))
        return null;
    if (!BARE_URL_START_RE.test(text.slice(start)))
        return null;
    let end = start;
    while (end < text.length) {
        const ch = text[end] ?? "";
        if (/\s/.test(ch) ||
            ch === "<" ||
            ch === ">" ||
            ch === '"' ||
            ch === "'" ||
            ch === "`") {
            break;
        }
        end += 1;
    }
    let candidate = text.slice(start, end);
    while (candidate.length > 0) {
        const last = candidate[candidate.length - 1] ?? "";
        if (TRAILING_URL_PUNCT.has(last)) {
            candidate = candidate.slice(0, -1);
            continue;
        }
        const open = URL_BRACKET_OPENERS.get(last);
        if (open !== undefined) {
            let opens = 0;
            let closes = 0;
            for (const ch of candidate) {
                if (ch === open)
                    opens += 1;
                else if (ch === last)
                    closes += 1;
            }
            if (closes > opens) {
                candidate = candidate.slice(0, -1);
                continue;
            }
        }
        break;
    }
    const schemeEnd = candidate.indexOf("://") + 3;
    if (candidate.length <= schemeEnd)
        return null;
    return candidate;
}
/**
 * Find the closing delimiter for `*`, `**`, `***`, `_`, `__`, `___`, or `~~`,
 * skipping escapes, inline code spans, autolinks, and Markdown links so
 * delimiters inside code or URLs never break surrounding emphasis.
 */
function findClosingDelimiter(text, start, delim, defs) {
    const ch = delim[0] ?? "";
    const len = delim.length;
    const checkIntraword = ch === "_";
    let i = start;
    while (i < text.length) {
        const cur = text[i];
        if (cur === "\\" && i + 1 < text.length) {
            i += 2;
            continue;
        }
        if (cur === "`") {
            let run = 0;
            while (text[i + run] === "`")
                run += 1;
            const close = findClosingBackticks(text, i + run, run);
            i = close !== -1 ? close + run : i + run;
            continue;
        }
        if (cur === "<") {
            const autoMatch = AUTOLINK_RE.exec(text.slice(i));
            if (autoMatch?.[0]) {
                i += autoMatch[0].length;
                continue;
            }
        }
        if (cur === "[") {
            const link = tryParseLink(text, i, defs);
            if (link) {
                i = link.endIndex;
                continue;
            }
        }
        if (cur === "h" || cur === "H") {
            const bare = scanBareUrl(text, i);
            if (bare) {
                i += bare.length;
                continue;
            }
        }
        if (cur === ch) {
            let run = 0;
            while (text[i + run] === ch)
                run += 1;
            const prev = text[i - 1];
            const next = text[i + run];
            const canClose = prev !== undefined &&
                !/\s/.test(prev) &&
                (!checkIntraword || !isWordChar(next));
            if (len === 1) {
                if (run === 1 && canClose)
                    return i;
                if (run === 3 && canClose)
                    return i + 2;
                i += run;
                continue;
            }
            if (len === 2) {
                if (run === 2 && canClose)
                    return i;
                if (run >= 3 && canClose)
                    return i + run - 2;
                i += run;
                continue;
            }
            if (run >= len && canClose)
                return i;
            i += run;
            continue;
        }
        i += 1;
    }
    return -1;
}
function renderLinkNode(href, title, children, key) {
    if (!isSafeHref(href)) {
        return _jsx(Fragment, { children: children }, key);
    }
    return (_jsx("a", { href: href, rel: "noopener noreferrer", target: isExternalHref(href) ? "_blank" : undefined, title: title !== undefined && title.length > 0 ? title : undefined, children: children }, key));
}
function parseAngleToken(text, pos, inLink, nextKey) {
    const slice = text.slice(pos);
    const brMatch = HTML_BR_RE.exec(slice);
    if (brMatch?.[0]) {
        return { node: _jsx("br", {}, nextKey()), endIndex: pos + brMatch[0].length };
    }
    if (!inLink) {
        const autoMatch = AUTOLINK_RE.exec(slice);
        if (autoMatch?.[1]) {
            const href = autoMatch[1];
            return {
                node: renderLinkNode(href, undefined, href, nextKey()),
                endIndex: pos + autoMatch[0].length,
            };
        }
    }
    return null;
}
function parseInline(text, defs, inLink, keyPrefix, depth = 0) {
    if (!text || depth > MAX_INLINE_DEPTH)
        return text ? [text] : [];
    const nodes = [];
    let plain = "";
    let pos = 0;
    let partIdx = 0;
    const flushPlain = () => {
        if (plain) {
            nodes.push(plain);
            plain = "";
        }
    };
    const nextKey = () => {
        const key = `${keyPrefix}-${String(partIdx)}`;
        partIdx += 1;
        return key;
    };
    while (pos < text.length) {
        const ch = text[pos] ?? "";
        // Backslash escape
        if (ch === "\\") {
            const next = text[pos + 1];
            if (next !== undefined && ESCAPABLE_PUNCTUATION.has(next)) {
                plain += next;
                pos += 2;
                continue;
            }
        }
        // Inline code span (single or multi-backtick)
        if (ch === "`") {
            let tickLen = 0;
            while (text[pos + tickLen] === "`")
                tickLen += 1;
            const close = findClosingBackticks(text, pos + tickLen, tickLen);
            if (close !== -1) {
                let code = text.slice(pos + tickLen, close);
                if (code.length >= 2 &&
                    code.startsWith(" ") &&
                    code.endsWith(" ") &&
                    code.trim().length > 0) {
                    code = code.slice(1, -1);
                }
                flushPlain();
                nodes.push(_jsx("code", { className: "od-markdown-code", children: code }, nextKey()));
                pos = close + tickLen;
                continue;
            }
            plain += text.slice(pos, pos + tickLen);
            pos += tickLen;
            continue;
        }
        // HTML line break <br> / <br /> or angle-bracket autolink <https://...>
        if (ch === "<") {
            const angle = parseAngleToken(text, pos, inLink, nextKey);
            if (angle) {
                flushPlain();
                nodes.push(angle.node);
                pos = angle.endIndex;
                continue;
            }
        }
        // Markdown inline or reference link
        if (!inLink && ch === "[") {
            const link = tryParseLink(text, pos, defs);
            if (link) {
                const key = nextKey();
                const children = parseInline(link.label, defs, true, `${key}-l`, depth + 1);
                flushPlain();
                nodes.push(renderLinkNode(link.href, link.title, children, key));
                pos = link.endIndex;
                continue;
            }
        }
        // Bare URL autolink literal
        if (!inLink && (ch === "h" || ch === "H")) {
            const bare = scanBareUrl(text, pos);
            if (bare) {
                flushPlain();
                nodes.push(renderLinkNode(bare, undefined, bare, nextKey()));
                pos += bare.length;
                continue;
            }
        }
        // Strikethrough ~~text~~
        if (ch === "~" &&
            text[pos + 1] === "~" &&
            text[pos + 2] !== undefined &&
            !/\s/.test(text[pos + 2] ?? "")) {
            const close = findClosingDelimiter(text, pos + 2, "~~", defs);
            if (close > pos + 2) {
                const key = nextKey();
                flushPlain();
                nodes.push(_jsx("del", { children: parseInline(text.slice(pos + 2, close), defs, inLink, `${key}-d`, depth + 1) }, key));
                pos = close + 2;
                continue;
            }
        }
        // Emphasis and strong (* / _)
        if (ch === "*" || ch === "_") {
            const intrawordBlocked = ch === "_" && isWordChar(text[pos - 1]);
            if (!intrawordBlocked) {
                let run = 0;
                while (text[pos + run] === ch)
                    run += 1;
                const afterRun = text[pos + run];
                const canOpen = afterRun !== undefined && !/\s/.test(afterRun);
                if (canOpen && run >= 3) {
                    const delim = ch.repeat(3);
                    const close = findClosingDelimiter(text, pos + 3, delim, defs);
                    if (close > pos + 3) {
                        const key = nextKey();
                        flushPlain();
                        nodes.push(_jsx("strong", { children: _jsx("em", { children: parseInline(text.slice(pos + 3, close), defs, inLink, `${key}-bi`, depth + 1) }) }, key));
                        pos = close + 3;
                        continue;
                    }
                }
                if (canOpen && run >= 2) {
                    const delim = ch.repeat(2);
                    const close = findClosingDelimiter(text, pos + 2, delim, defs);
                    if (close > pos + 2) {
                        const key = nextKey();
                        flushPlain();
                        nodes.push(_jsx("strong", { children: parseInline(text.slice(pos + 2, close), defs, inLink, `${key}-b`, depth + 1) }, key));
                        pos = close + 2;
                        continue;
                    }
                }
                if (canOpen && run === 1) {
                    const close = findClosingDelimiter(text, pos + 1, ch, defs);
                    if (close > pos + 1) {
                        const key = nextKey();
                        flushPlain();
                        nodes.push(_jsx("em", { children: parseInline(text.slice(pos + 1, close), defs, inLink, `${key}-i`, depth + 1) }, key));
                        pos = close + 1;
                        continue;
                    }
                }
            }
        }
        plain += ch;
        pos += 1;
    }
    flushPlain();
    return nodes;
}
function MarkdownInline({ defs, keyPrefix, text, }) {
    return _jsx(_Fragment, { children: parseInline(text, defs, false, keyPrefix) });
}
/** Split a Markdown table row on unescaped `|` outside inline code spans. */
function splitTableRow(line) {
    let trimmed = line.trim();
    if (trimmed.startsWith("|"))
        trimmed = trimmed.slice(1);
    if (trimmed.endsWith("|") && !trimmed.endsWith("\\|")) {
        trimmed = trimmed.slice(0, -1);
    }
    const cells = [];
    let current = "";
    let i = 0;
    while (i < trimmed.length) {
        const ch = trimmed[i] ?? "";
        if (ch === "\\" && trimmed[i + 1] === "|") {
            current += "|";
            i += 2;
            continue;
        }
        if (ch === "`") {
            let run = 0;
            while (trimmed[i + run] === "`")
                run += 1;
            const close = findClosingBackticks(trimmed, i + run, run);
            if (close !== -1) {
                current += trimmed.slice(i, close + run);
                i = close + run;
                continue;
            }
            current += trimmed.slice(i, i + run);
            i += run;
            continue;
        }
        if (ch === "|") {
            cells.push(current.trim());
            current = "";
            i += 1;
            continue;
        }
        current += ch;
        i += 1;
    }
    cells.push(current.trim());
    return cells;
}
function isTableLine(line) {
    return line.includes("|");
}
function parseTableAlignments(line) {
    const trimmed = line.trim();
    if (!trimmed.includes("|"))
        return null;
    const cells = splitTableRow(trimmed);
    if (cells.length === 0)
        return null;
    const alignments = [];
    for (const cell of cells) {
        if (!/^:?-{3,}:?$/.test(cell))
            return null;
        const left = cell.startsWith(":");
        const right = cell.endsWith(":");
        if (left && right)
            alignments.push("center");
        else if (right)
            alignments.push("right");
        else if (left)
            alignments.push("left");
        else
            alignments.push(null);
    }
    return alignments;
}
function tableAlignClass(align) {
    if (align === "center")
        return "od-markdown-align-center";
    if (align === "right")
        return "od-markdown-align-right";
    return undefined;
}
function isTableStart(lines, index) {
    const line = lines[index];
    const next = lines[index + 1];
    return (line !== undefined &&
        next !== undefined &&
        isTableLine(line) &&
        parseTableAlignments(next) !== null);
}
function extractLinkDefinitions(lines) {
    const defs = new Map();
    const defLines = new Set();
    let fenceChar = "";
    let fenceLen = 0;
    for (let i = 0; i < lines.length; i += 1) {
        const trimmed = (lines[i] ?? "").trim();
        if (fenceChar) {
            if (isClosingFence(trimmed, fenceChar, fenceLen)) {
                fenceChar = "";
                fenceLen = 0;
            }
            continue;
        }
        const open = FENCE_OPEN_RE.exec(trimmed);
        if (open?.[1]) {
            fenceChar = open[1][0] ?? "";
            fenceLen = open[1].length;
            continue;
        }
        const match = LINK_DEF_RE.exec(lines[i] ?? "");
        if (match?.[1]) {
            const key = normalizeRefLabel(match[1]);
            const rawHref = match[2] ?? match[3] ?? "";
            const title = match[4] ?? match[5] ?? match[6];
            if (key && rawHref) {
                defLines.add(i);
                if (!defs.has(key)) {
                    defs.set(key, title !== undefined
                        ? { href: unescapeHref(rawHref), title }
                        : { href: unescapeHref(rawHref) });
                }
            }
        }
    }
    return { defs, defLines };
}
function measureIndent(line) {
    let width = 0;
    for (const ch of line) {
        if (ch === " ")
            width += 1;
        else if (ch === "\t")
            width += 2;
        else
            break;
    }
    return width;
}
function matchListItem(line) {
    const unordered = UNORDERED_ITEM_RE.exec(line);
    if (unordered?.[1] !== undefined && unordered[2] !== undefined) {
        return {
            ordered: false,
            indent: measureIndent(unordered[1]),
            content: unordered[2],
        };
    }
    const ordered = ORDERED_ITEM_RE.exec(line);
    if (ordered?.[1] !== undefined && ordered[2] !== undefined) {
        return {
            ordered: true,
            indent: measureIndent(ordered[1]),
            content: ordered[2],
        };
    }
    return null;
}
function parseListBlock(lines, startIndex, ordered, baseIndent, defs, defLines, keyPrefix, depth) {
    const items = [];
    let i = startIndex;
    let itemIdx = 0;
    while (i < lines.length) {
        if (defLines.has(i))
            break;
        const item = matchListItem(lines[i] ?? "");
        if (item?.ordered !== ordered || item.indent !== baseIndent) {
            break;
        }
        const itemKey = `${keyPrefix}-${ordered ? "o" : "u"}-${String(itemIdx)}`;
        itemIdx += 1;
        const textParts = [item.content];
        const nestedBlocks = [];
        i += 1;
        while (i < lines.length) {
            const cur = lines[i] ?? "";
            const curTrim = cur.trim();
            if (!curTrim || defLines.has(i))
                break;
            const curIndent = measureIndent(cur);
            const nextItem = matchListItem(cur);
            if (nextItem) {
                if (nextItem.indent > baseIndent && depth < MAX_BLOCK_DEPTH) {
                    const nested = parseListBlock(lines, i, nextItem.ordered, nextItem.indent, defs, defLines, `${itemKey}-n${String(nestedBlocks.length)}`, depth + 1);
                    nestedBlocks.push(nested.node);
                    i = nested.nextIndex;
                    continue;
                }
                break;
            }
            if (curIndent <= baseIndent)
                break;
            if (curTrim.startsWith(">")) {
                const quoteLines = [];
                while (i < lines.length) {
                    const qLine = lines[i] ?? "";
                    if (measureIndent(qLine) <= baseIndent ||
                        !qLine.trim().startsWith(">")) {
                        break;
                    }
                    quoteLines.push(qLine.trim().replace(/^>\s?/, ""));
                    i += 1;
                }
                const quoteKey = `${itemKey}-q${String(nestedBlocks.length)}`;
                nestedBlocks.push(_jsx("blockquote", { className: "od-markdown-quote", children: parseBlocks(quoteLines, defs, new Set(), quoteKey, depth + 1) }, quoteKey));
                continue;
            }
            if (FENCE_OPEN_RE.test(curTrim) ||
                HEADING_RE.test(curTrim) ||
                HR_RE.test(curTrim)) {
                break;
            }
            textParts.push(curTrim);
            i += 1;
        }
        const joinedText = textParts.join(" ");
        items.push(_jsxs("li", { children: [_jsx(MarkdownInline, { defs: defs, keyPrefix: `${itemKey}-t`, text: joinedText }), nestedBlocks] }, itemKey));
    }
    const node = ordered ? (_jsx("ol", { className: "od-markdown-list", children: items }, keyPrefix)) : (_jsx("ul", { className: "od-markdown-list", children: items }, keyPrefix));
    return { node, nextIndex: i };
}
function parseBlocks(lines, defs, defLines, keyPrefix, depth = 0) {
    const blocks = [];
    let i = 0;
    let blockKey = 0;
    while (i < lines.length) {
        const line = lines[i] ?? "";
        const trimmed = line.trim();
        if (!trimmed || defLines.has(i)) {
            i += 1;
            continue;
        }
        const key = `${keyPrefix}-b-${String(blockKey)}`;
        blockKey += 1;
        // Fenced code block (``` or ~~~)
        const fenceOpen = FENCE_OPEN_RE.exec(trimmed);
        if (fenceOpen?.[1]) {
            const fenceChar = fenceOpen[1][0] ?? "`";
            const fenceLen = fenceOpen[1].length;
            const codeLines = [];
            i += 1;
            while (i < lines.length) {
                const curTrim = (lines[i] ?? "").trim();
                if (isClosingFence(curTrim, fenceChar, fenceLen)) {
                    i += 1;
                    break;
                }
                codeLines.push(lines[i] ?? "");
                i += 1;
            }
            blocks.push(_jsx("pre", { className: "od-markdown-pre", children: _jsx("code", { children: codeLines.join("\n") }) }, key));
            continue;
        }
        // Horizontal rule
        if (HR_RE.test(trimmed)) {
            blocks.push(_jsx("hr", { className: "od-markdown-hr" }, key));
            i += 1;
            continue;
        }
        // Heading
        const heading = HEADING_RE.exec(trimmed);
        if (heading?.[1] && heading[2]) {
            const level = heading[1].length;
            const headingText = heading[2].trim();
            if (level <= 2) {
                blocks.push(_jsx("h3", { className: "od-markdown-h2", children: _jsx(MarkdownInline, { defs: defs, keyPrefix: `${key}-h`, text: headingText }) }, key));
            }
            else if (level === 3) {
                blocks.push(_jsx("h4", { className: "od-markdown-h3", children: _jsx(MarkdownInline, { defs: defs, keyPrefix: `${key}-h`, text: headingText }) }, key));
            }
            else {
                blocks.push(_jsx("h5", { className: "od-markdown-h4", children: _jsx(MarkdownInline, { defs: defs, keyPrefix: `${key}-h`, text: headingText }) }, key));
            }
            i += 1;
            continue;
        }
        // Markdown table
        if (isTableStart(lines, i)) {
            const headers = splitTableRow(line);
            const alignments = parseTableAlignments(lines[i + 1] ?? "") ?? [];
            i += 2;
            const rows = [];
            while (i < lines.length &&
                !defLines.has(i) &&
                isTableLine(lines[i] ?? "")) {
                const rowLine = (lines[i] ?? "").trim();
                if (!rowLine)
                    break;
                rows.push(splitTableRow(rowLine));
                i += 1;
            }
            blocks.push(_jsx("div", { className: "od-markdown-table-wrap", children: _jsxs("table", { className: "od-markdown-table", children: [_jsx("thead", { children: _jsx("tr", { children: headers.map((cell, ci) => (_jsx("th", { className: tableAlignClass(alignments[ci]), children: _jsx(MarkdownInline, { defs: defs, keyPrefix: `${key}-h-${String(ci)}`, text: cell }) }, `${key}-h-${String(ci)}`))) }) }), _jsx("tbody", { children: rows.map((row, ri) => (_jsx("tr", { children: row.map((cell, ci) => (_jsx("td", { className: tableAlignClass(alignments[ci]), children: _jsx(MarkdownInline, { defs: defs, keyPrefix: `${key}-r-${String(ri)}-c-${String(ci)}`, text: cell }) }, `${key}-r-${String(ri)}-c-${String(ci)}`))) }, `${key}-r-${String(ri)}`))) })] }) }, key));
            continue;
        }
        // Blockquote
        if (trimmed.startsWith(">")) {
            const quoteLines = [];
            while (i < lines.length && (lines[i] ?? "").trim().startsWith(">")) {
                quoteLines.push((lines[i] ?? "").trim().replace(/^>\s?/, ""));
                i += 1;
            }
            blocks.push(_jsx("blockquote", { className: "od-markdown-quote", children: depth < MAX_BLOCK_DEPTH
                    ? parseBlocks(quoteLines, defs, new Set(), key, depth + 1)
                    : quoteLines.map((ql, qi) => (_jsxs(Fragment, { children: [qi > 0 ? _jsx("br", {}) : null, _jsx(MarkdownInline, { defs: defs, keyPrefix: `${key}-q-${String(qi)}`, text: ql })] }, `${key}-q-${String(qi)}`))) }, key));
            continue;
        }
        // Unordered or ordered list
        const listItem = matchListItem(line);
        if (listItem) {
            const parsed = parseListBlock(lines, i, listItem.ordered, listItem.indent, defs, defLines, key, depth);
            blocks.push(parsed.node);
            i = parsed.nextIndex;
            continue;
        }
        // Paragraph
        const paraLines = [];
        while (i < lines.length) {
            if (defLines.has(i))
                break;
            const cur = lines[i] ?? "";
            const curTrim = cur.trim();
            if (!curTrim ||
                FENCE_OPEN_RE.test(curTrim) ||
                curTrim.startsWith(">") ||
                HEADING_RE.test(curTrim) ||
                matchListItem(cur) !== null ||
                HR_RE.test(curTrim) ||
                isTableStart(lines, i)) {
                break;
            }
            paraLines.push(cur);
            i += 1;
        }
        blocks.push(_jsx("p", { className: "od-markdown-p", children: paraLines.map((pl, pi) => (_jsxs(Fragment, { children: [pi > 0 ? _jsx("br", {}) : null, _jsx(MarkdownInline, { defs: defs, keyPrefix: `${key}-p-${String(pi)}`, text: pl })] }, `${key}-p-${String(pi)}`))) }, key));
    }
    return blocks;
}
/**
 * A small Markdown view with no dependencies: headings, paragraphs, nested
 * lists, quotes, code, rules, tables, inline `<br>` line breaks, links
 * (inline, reference, and bare URLs), bold, italic, and strikethrough. Links
 * accept only http, https, a root path, or a fragment.
 */
export function MarkdownView({ className, source }) {
    const lines = source.replace(/\r\n/g, "\n").split("\n");
    const { defs, defLines } = extractLinkDefinitions(lines);
    const blocks = parseBlocks(lines, defs, defLines, "md");
    return (_jsx("div", { className: className ? `od-markdown ${className}` : "od-markdown", children: blocks }));
}
//# sourceMappingURL=MarkdownView.js.map