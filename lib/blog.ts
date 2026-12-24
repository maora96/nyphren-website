import {
  escapeHtml,
  spansToHtml,
  toSiteBlocks,
  type SiteBlock,
} from "./blocks";
import {
  getBody,
  getPublishedBySlug,
  listNewsletterQueue,
  listPublished,
  markNewsletterSent as markSent,
  type Entry,
} from "./db";

export type { RichTextSpan } from "./blocks";

export type BlogPostMeta = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  published: boolean;
  publishDate: string | null;
  tags: string[];
  featured: boolean;
  coverUrl: string | null;
  showOnBlog: boolean;
};

export type BlogBlock = SiteBlock;

function toPostMeta(entry: Entry): BlogPostMeta {
  return {
    id: entry.id,
    title: entry.title,
    slug: entry.slug,
    excerpt: entry.summary,
    published: entry.published,
    publishDate: entry.publishDate,
    tags: entry.tags,
    featured: entry.featured,
    coverUrl: entry.coverUrl,
    showOnBlog: entry.showOnBlog,
  };
}

async function publishedPosts(): Promise<BlogPostMeta[]> {
  return (await listPublished("post"))
    .map(toPostMeta)
    .filter((post) => post.slug && post.title);
}

/** Posts shown on the blog (newsletter exclusives left out). */
export async function getAllPublishedPosts(): Promise<BlogPostMeta[]> {
  return (await publishedPosts()).filter((post) => post.showOnBlog);
}

/** Newsletter exclusives, for the subscriber archive. */
export async function getNewsletterArchivePosts(): Promise<BlogPostMeta[]> {
  const entries = await listPublished("post");
  return entries
    .filter((e) => e.sendToNewsletter && !e.showOnBlog)
    .map(toPostMeta)
    .filter((post) => post.slug && post.title);
}

export async function getPostBySlug(
  slug: string,
): Promise<BlogPostMeta | null> {
  const entry = await getPublishedBySlug("post", slug);
  return entry ? toPostMeta(entry) : null;
}

export async function getPageBlocks(postId: string): Promise<BlogBlock[]> {
  return toSiteBlocks(await getBody(postId));
}

/* ------------------------------------------------------------------ */
/* Newsletter                                                           */
/* ------------------------------------------------------------------ */

export async function getNewsletterPosts({
  limit,
  includeNewsletterOnly,
}: {
  limit: number;
  includeNewsletterOnly: boolean;
}): Promise<BlogPostMeta[]> {
  let posts = (await listNewsletterQueue())
    .map(toPostMeta)
    .filter((post) => post.slug && post.title);

  if (!includeNewsletterOnly) {
    posts = posts.filter((post) => post.showOnBlog);
  }

  return posts.slice(0, limit);
}

export async function getPendingNewsletterPosts(): Promise<BlogPostMeta[]> {
  return (await listNewsletterQueue())
    .map(toPostMeta)
    .filter((post) => post.slug && post.title)
    .reverse();
}

export async function markNewsletterSent(postId: string) {
  await markSent(postId);
}

/** A post's content as email-safe HTML. */
export function renderBlocksToHtml(blocks: SiteBlock[]): string {
  const p = "margin: 0 0 16px; color: #4D4859; font-size: 16px; line-height: 1.9;";
  const li = "margin: 8px 0; color: #4D4859; line-height: 1.8;";
  let html = "";
  let openList: "ul" | "ol" | null = null;

  const closeList = () => {
    if (openList) html += `</${openList}>`;
    openList = null;
  };

  for (const block of blocks) {
    const listTag =
      block.type === "bulleted_list_item"
        ? "ul"
        : block.type === "numbered_list_item"
          ? "ol"
          : null;

    if (listTag !== openList) {
      closeList();
      if (listTag) {
        html += `<${listTag} style="margin: 0 0 16px; padding-left: 22px;">`;
        openList = listTag;
      }
    }

    if (block.type === "image") {
      if (!block.imageUrl) continue;
      html += `<div style="margin: 22px 0;"><img src="${escapeHtml(block.imageUrl)}" alt="${escapeHtml(block.caption ?? "")}" style="display:block; width:100%; height:auto; border-radius:16px;" />${
        block.caption
          ? `<div style="margin-top:8px; text-align:center; font-size:13px; color:#625D6E;">${escapeHtml(block.caption)}</div>`
          : ""
      }</div>`;
      continue;
    }

    if (!block.text) continue;
    const inner = spansToHtml(block.richText);

    if (listTag) {
      html += `<li style="${li}">${inner}</li>`;
    } else if (block.type === "heading_1") {
      html += `<h1 style="font-family: Georgia, 'Times New Roman', serif; font-size: 34px; line-height: 1.1; color: #2E2840; margin: 28px 0 14px;">${inner}</h1>`;
    } else if (block.type === "heading_2") {
      html += `<h2 style="font-family: Georgia, 'Times New Roman', serif; font-size: 28px; line-height: 1.15; color: #2E2840; margin: 24px 0 12px;">${inner}</h2>`;
    } else if (block.type === "heading_3") {
      html += `<h3 style="font-family: Georgia, 'Times New Roman', serif; font-size: 22px; line-height: 1.2; color: #2E2840; margin: 20px 0 10px;">${inner}</h3>`;
    } else if (block.type === "quote") {
      html += `<blockquote style="margin: 22px 0; padding-left: 16px; border-left: 4px solid #B9A8E0; color: #4D4859; font-style: italic; line-height: 1.8;">${inner}</blockquote>`;
    } else {
      html += `<p style="${p}">${inner}</p>`;
    }
  }
  closeList();
  return html;
}

export function calculateReadingTimeFromBlocks(
  blocks: Array<{ type: string; text: string }>,
): string {
  const fullText = blocks
    .map((block) => block.text ?? "")
    .join(" ")
    .trim();

  const words = fullText.split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 200));

  return `${minutes} min`;
}
