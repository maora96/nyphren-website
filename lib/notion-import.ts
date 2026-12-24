import { put } from "@vercel/blob";
import {
  notion,
  NOTION_BLOG_DATA_SOURCE_ID,
  NOTION_PROJECTS_DATA_SOURCE_ID,
  NOTION_PUBLISHED_WORKS_DATA_SOURCE_ID,
} from "./notion";
import {
  newBlockId,
  spansToInline,
  type RichTextSpan,
  type StoredBlock,
  type TextBlockType,
} from "./blocks";
import { createEntry, ensureSchema, sql, type EntryType } from "./db";
import { slugify } from "./slug";

/**
 * One-off copy of everything in the three Notion databases into the site's
 * own database. Safe to run again: anything already copied is skipped, so
 * edits made in the site editor are never overwritten.
 */

export type ImportReport = {
  created: string[];
  skipped: string[];
  warnings: string[];
};

const SOURCES: Array<[EntryType, string]> = [
  ["post", NOTION_BLOG_DATA_SOURCE_ID as string],
  ["project", NOTION_PROJECTS_DATA_SOURCE_ID as string],
  ["work", NOTION_PUBLISHED_WORKS_DATA_SOURCE_ID as string],
];

const TEXT_TYPES: TextBlockType[] = [
  "paragraph",
  "heading_1",
  "heading_2",
  "heading_3",
  "bulleted_list_item",
  "numbered_list_item",
  "quote",
];

export async function importFromNotion(): Promise<ImportReport> {
  await ensureSchema();
  const report: ImportReport = { created: [], skipped: [], warnings: [] };

  const existing = new Set(
    ((await sql()`select notion_id from entries where notion_id is not null`) as Array<{
      notion_id: string;
    }>).map((r) => r.notion_id),
  );

  for (const [type, dataSourceId] of SOURCES) {
    for (const page of await queryAll(dataSourceId)) {
      const props = page.properties ?? {};
      const title = plain(props.Name?.title) || "Untitled";
      const label = `${title} (${type})`;

      if (existing.has(page.id)) {
        report.skipped.push(label);
        continue;
      }

      const slugProp = plain(props.slug?.rich_text);
      const slug = slugProp || slugify(title) || page.id;
      // The old site hid anything without a slug: keep those as drafts.
      const published = Boolean(props.published?.checkbox) && Boolean(slugProp);

      const body = await importBlocks(page.id, label, report);
      const coverUrl = await importCover(page, label, report);

      const id = await createEntry({
        type,
        slug,
        title,
        summary: plain(
          type === "post" ? props.excerpt?.rich_text : props.description?.rich_text,
        ),
        body,
        coverUrl,
        tags: (props.tags?.multi_select ?? []).map((t: { name: string }) => t.name),
        featured: Boolean(props.featured?.checkbox),
        status: type === "project" ? (props.status?.select?.name ?? null) : null,
        url: type === "work" ? (props.url?.url ?? null) : null,
        publishDate: (props.publish_date?.date?.start ?? "").slice(0, 10) || null,
        published,
        showOnBlog: type === "post" ? Boolean(props.show_on_blog?.checkbox) : true,
        sendToNewsletter: Boolean(props.send_to_newsletter?.checkbox),
        newsletterSent: Boolean(props.newsletter_sent?.checkbox),
        notionId: page.id,
      });

      if (id) {
        report.created.push(label);
      } else {
        report.skipped.push(`${label}: the slug "${slug}" is already used`);
      }
    }
  }

  return report;
}

/* ------------------------------------------------------------------ */

// The Notion client's result types are unions that don't help here.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type NotionObject = any;

async function queryAll(dataSourceId: string): Promise<NotionObject[]> {
  const pages: NotionObject[] = [];
  let cursor: string | undefined;
  do {
    const response = await notion.dataSources.query({
      data_source_id: dataSourceId,
      start_cursor: cursor,
      page_size: 100,
    });
    pages.push(...response.results);
    cursor = response.has_more ? (response.next_cursor ?? undefined) : undefined;
  } while (cursor);
  return pages;
}

async function listChildren(blockId: string): Promise<NotionObject[]> {
  const blocks: NotionObject[] = [];
  let cursor: string | undefined;
  do {
    const response = await notion.blocks.children.list({
      block_id: blockId,
      start_cursor: cursor,
      page_size: 100,
    });
    blocks.push(...response.results);
    cursor = response.has_more ? (response.next_cursor ?? undefined) : undefined;
  } while (cursor);
  return blocks;
}

async function importBlocks(
  pageId: string,
  label: string,
  report: ImportReport,
): Promise<StoredBlock[]> {
  const out: StoredBlock[] = [];
  const skippedTypes = new Set<string>();

  for (const block of await listChildren(pageId)) {
    if ((TEXT_TYPES as string[]).includes(block.type)) {
      out.push({
        id: newBlockId(),
        type: block.type,
        text: spansToInline(toSpans(block[block.type]?.rich_text)),
      });
      continue;
    }

    if (block.type === "image") {
      const image = block.image;
      const source =
        image?.type === "external" ? image.external?.url : image?.file?.url;
      if (!source) continue;
      out.push({
        id: newBlockId(),
        type: "image",
        text: "",
        url:
          image.type === "file"
            ? await rehost(source, label, report)
            : source,
        caption: plain(image.caption),
      });
      continue;
    }

    skippedTypes.add(block.type);
  }

  if (skippedTypes.size) {
    report.warnings.push(
      `${label}: left out block types the site never showed (${[...skippedTypes].join(", ")})`,
    );
  }
  return out;
}

async function importCover(
  page: NotionObject,
  label: string,
  report: ImportReport,
): Promise<string | null> {
  const cover = page.cover;
  if (!cover) return null;
  if (cover.type === "external") return cover.external?.url ?? null;
  if (cover.type === "file" && cover.file?.url) {
    return rehost(cover.file.url, label, report);
  }
  return null;
}

/** Notion's file links expire after an hour, so copy the image to Blob. */
async function rehost(
  url: string,
  label: string,
  report: ImportReport,
): Promise<string> {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`download failed (${response.status})`);
    const contentType = response.headers.get("content-type") ?? "image/jpeg";
    const name =
      decodeURIComponent(new URL(url).pathname.split("/").pop() ?? "image") ||
      "image";
    const blob = await put(
      `images/${name.replace(/[^\w.-]+/g, "-")}`,
      Buffer.from(await response.arrayBuffer()),
      {
        access: "public",
        addRandomSuffix: true,
        contentType,
        token: process.env.BLOB_READ_WRITE_TOKEN,
      },
    );
    return blob.url;
  } catch (error) {
    report.warnings.push(
      `${label}: couldn't copy an image (${error instanceof Error ? error.message : String(error)})`,
    );
    return url;
  }
}

function toSpans(richText: NotionObject[] = []): RichTextSpan[] {
  return richText.map((item) => ({
    text: item.plain_text ?? "",
    href: item.href ?? item.text?.link?.url ?? null,
    bold: Boolean(item.annotations?.bold),
    italic: Boolean(item.annotations?.italic),
    underline: Boolean(item.annotations?.underline),
    strikethrough: Boolean(item.annotations?.strikethrough),
    code: Boolean(item.annotations?.code),
  }));
}

function plain(richText: NotionObject[] | undefined): string {
  if (!Array.isArray(richText)) return "";
  return richText.map((item) => item.plain_text ?? "").join("");
}
