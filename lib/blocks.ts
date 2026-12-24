/**
 * The content format shared by the editor, the database and the site.
 *
 * A post (or project, or published work) is a list of blocks. Text blocks
 * keep their formatting as light markdown:
 *   **bold**  *italic*  __underline__  ~~strikethrough~~  `code`  [text](url)
 * A backslash keeps the next character literal: \* stays a star.
 */

export const TEXT_BLOCK_TYPES = [
  "paragraph",
  "heading_1",
  "heading_2",
  "heading_3",
  "bulleted_list_item",
  "numbered_list_item",
  "quote",
] as const;

export type TextBlockType = (typeof TEXT_BLOCK_TYPES)[number];
export type BlockType = TextBlockType | "image";

/** A block as the editor and the database store it. */
export type StoredBlock = {
  id: string;
  type: BlockType;
  /** Inline markdown for text blocks; empty for images. */
  text: string;
  /** Images only. */
  url?: string;
  caption?: string;
};

export type RichTextSpan = {
  text: string;
  href: string | null;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikethrough: boolean;
  code: boolean;
};

/** A block as the pages render it (same shape the Notion version had). */
export type SiteBlock = {
  type: BlockType;
  text: string;
  richText: RichTextSpan[];
  imageUrl?: string | null;
  caption?: string;
};

export function newBlockId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function isBlockType(value: unknown): value is BlockType {
  return (
    value === "image" ||
    (TEXT_BLOCK_TYPES as readonly string[]).includes(value as string)
  );
}

/** Cleans whatever came from the editor or the database. */
export function normalizeBlocks(value: unknown): StoredBlock[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((b) => b && typeof b === "object" && isBlockType(b.type))
    .map((b) => ({
      id: typeof b.id === "string" && b.id ? b.id : newBlockId(),
      type: b.type as BlockType,
      text: typeof b.text === "string" ? b.text : "",
      ...(b.type === "image"
        ? {
            url: typeof b.url === "string" ? b.url : "",
            caption: typeof b.caption === "string" ? b.caption : "",
          }
        : {}),
    }));
}

export function toSiteBlocks(blocks: StoredBlock[]): SiteBlock[] {
  return blocks
    .filter((b) => (b.type === "image" ? Boolean(b.url) : true))
    .map((b) => {
      if (b.type === "image") {
        return {
          type: "image",
          text: "",
          richText: [],
          imageUrl: b.url ?? null,
          caption: b.caption ?? "",
        };
      }
      const richText = parseInline(b.text);
      return { type: b.type, text: plainText(richText), richText };
    });
}

export function plainText(spans: RichTextSpan[]): string {
  return spans.map((s) => s.text).join("");
}

/* ------------------------------------------------------------------ */
/* Inline markdown → spans                                              */
/* ------------------------------------------------------------------ */

type Format = Omit<RichTextSpan, "text" | "href">;

const PLAIN: Format = {
  bold: false,
  italic: false,
  underline: false,
  strikethrough: false,
  code: false,
};

// Longest markers first, so ** is not read as two *.
const MARKERS: Array<[string, keyof Format]> = [
  ["**", "bold"],
  ["__", "underline"],
  ["~~", "strikethrough"],
  ["*", "italic"],
];

export function parseInline(source: string): RichTextSpan[] {
  const out: RichTextSpan[] = [];
  walk(source, PLAIN, null, out);
  return mergeSpans(out);
}

function walk(
  s: string,
  fmt: Format,
  href: string | null,
  out: RichTextSpan[],
) {
  let buf = "";
  const flush = () => {
    if (buf) out.push({ text: buf, href, ...fmt });
    buf = "";
  };

  let i = 0;
  outer: while (i < s.length) {
    const c = s[i];

    if (c === "\\" && i + 1 < s.length) {
      buf += s[i + 1];
      i += 2;
      continue;
    }

    if (c === "`") {
      const end = s.indexOf("`", i + 1);
      if (end > i + 1) {
        flush();
        out.push({ text: s.slice(i + 1, end), href, ...fmt, code: true });
        i = end + 1;
        continue;
      }
    }

    if (c === "[" && !href) {
      const link = matchLink(s, i);
      if (link) {
        flush();
        walk(link.text, fmt, link.url, out);
        i = link.end;
        continue;
      }
    }

    for (const [marker, key] of MARKERS) {
      if (!fmt[key] && s.startsWith(marker, i)) {
        const start = i + marker.length;
        const end = findClose(s, marker, start);
        if (end !== -1) {
          flush();
          walk(s.slice(start, end), { ...fmt, [key]: true }, href, out);
          i = end + marker.length;
          continue outer;
        }
      }
    }

    buf += c;
    i += 1;
  }
  flush();
}

/** Where `marker` closes, or -1. The content can't start or end with a space. */
function findClose(s: string, marker: string, start: number): number {
  if (start >= s.length || /\s/.test(s[start])) return -1;
  let j = start;
  while (j < s.length) {
    if (s[j] === "\\") {
      j += 2;
      continue;
    }
    if (s[j] === "`") {
      const end = s.indexOf("`", j + 1);
      if (end !== -1) {
        j = end + 1;
        continue;
      }
    }
    if (marker === "*" && s.startsWith("**", j)) {
      // Skip a nested bold so it doesn't close the italic.
      const inner = findClose(s, "**", j + 2);
      if (inner !== -1) {
        j = inner + 2;
        continue;
      }
    }
    if (s.startsWith(marker, j) && j > start && !/\s/.test(s[j - 1])) {
      return j;
    }
    j += 1;
  }
  return -1;
}

function matchLink(
  s: string,
  open: number,
): { text: string; url: string; end: number } | null {
  let depth = 0;
  let j = open;
  for (; j < s.length; j++) {
    if (s[j] === "\\") {
      j += 1;
      continue;
    }
    if (s[j] === "[") depth += 1;
    if (s[j] === "]") {
      depth -= 1;
      if (depth === 0) break;
    }
  }
  if (j >= s.length || s[j + 1] !== "(") return null;
  const close = s.indexOf(")", j + 2);
  if (close === -1) return null;
  const url = s.slice(j + 2, close).trim();
  if (!url || /\s/.test(url)) return null;
  return { text: s.slice(open + 1, j), url, end: close + 1 };
}

function sameFormat(a: RichTextSpan, b: RichTextSpan) {
  return (
    a.href === b.href &&
    a.bold === b.bold &&
    a.italic === b.italic &&
    a.underline === b.underline &&
    a.strikethrough === b.strikethrough &&
    a.code === b.code
  );
}

function mergeSpans(spans: RichTextSpan[]): RichTextSpan[] {
  const out: RichTextSpan[] = [];
  for (const span of spans) {
    const last = out[out.length - 1];
    if (last && sameFormat(last, span)) last.text += span.text;
    else out.push({ ...span });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Spans → inline markdown (used when copying from Notion)              */
/* ------------------------------------------------------------------ */

function escapeInline(text: string): string {
  return text
    .replace(/[\\`*[\]]/g, "\\$&")
    .replace(/__/g, "\\_\\_")
    .replace(/~~/g, "\\~\\~");
}

function wrap(text: string, marker: string): string {
  // Keep spaces outside the markers: "**word** " not "**word **".
  const m = text.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!m || !m[2]) return text;
  return `${m[1]}${marker}${m[2]}${marker}${m[3]}`;
}

function spanToInline(span: RichTextSpan): string {
  let t = span.code ? `\`${span.text.replace(/`/g, "'")}\`` : escapeInline(span.text);
  if (span.strikethrough) t = wrap(t, "~~");
  if (span.underline) t = wrap(t, "__");
  if (span.italic) t = wrap(t, "*");
  if (span.bold) t = wrap(t, "**");
  return t;
}

export function spansToInline(spans: RichTextSpan[]): string {
  let out = "";
  let i = 0;
  while (i < spans.length) {
    const href = spans[i].href;
    if (!href) {
      out += spanToInline(spans[i]);
      i += 1;
      continue;
    }
    // One link around consecutive spans that share it.
    let inner = "";
    while (i < spans.length && spans[i].href === href) {
      inner += spanToInline(spans[i]);
      i += 1;
    }
    out += `[${inner}](${href.replace(/\s/g, "%20").replace(/\)/g, "%29")})`;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Spans → email HTML                                                   */
/* ------------------------------------------------------------------ */

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function spansToHtml(spans: RichTextSpan[]): string {
  return spans
    .map((s) => {
      let h = escapeHtml(s.text);
      if (s.code) h = `<code>${h}</code>`;
      if (s.strikethrough) h = `<s>${h}</s>`;
      if (s.underline) h = `<u>${h}</u>`;
      if (s.italic) h = `<em>${h}</em>`;
      if (s.bold) h = `<strong>${h}</strong>`;
      if (s.href) {
        h = `<a href="${escapeHtml(s.href)}" style="color:#66548F;">${h}</a>`;
      }
      return h;
    })
    .join("");
}
