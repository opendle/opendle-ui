import { Fragment, type ReactNode } from "react";

function isSafeHref(raw: string): boolean {
  const trimmed = raw.trim().toLowerCase();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("#")
  );
}

const INLINE_PATTERN =
  /(`[^`\n]+`)|(\[([^\]]+)\]\(([^)\s]+)\))|(\*\*([^*]+)\*\*|__([^_]+)__)|(\*([^*\n]+)\*|_([^_\n]+)_)/g;

function MarkdownInline({ text }: { readonly text: string }) {
  const nodes: ReactNode[] = [];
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
      nodes.push(
        <code className="od-markdown-code" key={key}>
          {match[1].slice(1, -1)}
        </code>,
      );
    } else if (match[2] && match[3] && match[4]) {
      const href = match[4];
      if (isSafeHref(href)) {
        nodes.push(
          <a
            href={href}
            key={key}
            rel="noopener noreferrer"
            target={href.startsWith("http") ? "_blank" : undefined}
          >
            {match[3]}
          </a>,
        );
      } else {
        nodes.push(match[3]);
      }
    } else if (match[5]) {
      nodes.push(<strong key={key}>{match[6] ?? match[7]}</strong>);
    } else if (match[8]) {
      nodes.push(<em key={key}>{match[9] ?? match[10]}</em>);
    }

    lastIndex = idx + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return <>{nodes}</>;
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

function isTableLine(line: string): boolean {
  return line.includes("|");
}

function isTableSeparator(line: string): boolean {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}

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
export function MarkdownView({ className, source }: MarkdownViewProps) {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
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
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !(lines[i] ?? "").trim().startsWith("```")) {
        codeLines.push(lines[i] ?? "");
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push(
        <pre className="od-markdown-pre" key={key}>
          <code>{codeLines.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr className="od-markdown-hr" key={key} />);
      i += 1;
      continue;
    }

    // Heading
    const heading = /^(#{1,6})\s+(.+)$/.exec(trimmed);
    if (heading?.[1] && heading[2]) {
      const level = heading[1].length;
      const headingText = heading[2].trim();
      if (level <= 2) {
        blocks.push(
          <h3 className="od-markdown-h2" key={key}>
            <MarkdownInline text={headingText} />
          </h3>,
        );
      } else if (level === 3) {
        blocks.push(
          <h4 className="od-markdown-h3" key={key}>
            <MarkdownInline text={headingText} />
          </h4>,
        );
      } else {
        blocks.push(
          <h5 className="od-markdown-h4" key={key}>
            <MarkdownInline text={headingText} />
          </h5>,
        );
      }
      i += 1;
      continue;
    }

    // Markdown table
    if (
      isTableLine(line) &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1] ?? "")
    ) {
      const headers = splitTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && isTableLine(lines[i] ?? "")) {
        const rowLine = (lines[i] ?? "").trim();
        if (!rowLine) break;
        rows.push(splitTableRow(rowLine));
        i += 1;
      }
      blocks.push(
        <div className="od-markdown-table-wrap" key={key}>
          <table className="od-markdown-table">
            <thead>
              <tr>
                {headers.map((cell, ci) => (
                  <th key={`${key}-h-${String(ci)}`}>
                    <MarkdownInline text={cell} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr key={`${key}-r-${String(ri)}`}>
                  {row.map((cell, ci) => (
                    <td key={`${key}-r-${String(ri)}-c-${String(ci)}`}>
                      <MarkdownInline text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && (lines[i] ?? "").trim().startsWith(">")) {
        quoteLines.push((lines[i] ?? "").trim().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push(
        <blockquote className="od-markdown-quote" key={key}>
          {quoteLines.map((ql, qi) => (
            <Fragment key={`${key}-q-${String(qi)}`}>
              {qi > 0 ? <br /> : null}
              <MarkdownInline text={ql} />
            </Fragment>
          ))}
        </blockquote>,
      );
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i] ?? "")) {
        items.push((lines[i] ?? "").replace(/^\s*[-*+]\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ul className="od-markdown-list" key={key}>
          {items.map((item, idx) => (
            <li key={`${key}-u-${String(idx)}`}>
              <MarkdownInline text={item} />
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i] ?? "")) {
        items.push((lines[i] ?? "").replace(/^\s*\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ol className="od-markdown-list" key={key}>
          {items.map((item, idx) => (
            <li key={`${key}-o-${String(idx)}`}>
              <MarkdownInline text={item} />
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i] ?? "";
      const curTrim = cur.trim();
      if (
        !curTrim ||
        curTrim.startsWith("```") ||
        curTrim.startsWith(">") ||
        /^(#{1,6})\s+/.test(curTrim) ||
        /^[-*+]\s+/.test(curTrim) ||
        /^\d+\.\s+/.test(curTrim) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(curTrim)
      ) {
        break;
      }
      paraLines.push(cur);
      i += 1;
    }
    blocks.push(
      <p className="od-markdown-p" key={key}>
        {paraLines.map((pl, pi) => (
          <Fragment key={`${key}-p-${String(pi)}`}>
            {pi > 0 ? <br /> : null}
            <MarkdownInline text={pl} />
          </Fragment>
        ))}
      </p>,
    );
  }

  return (
    <div className={className ? `od-markdown ${className}` : "od-markdown"}>
      {blocks}
    </div>
  );
}
