import { toSiteBlocks, type SiteBlock } from "./blocks";
import { getBody, getPublishedBySlug, listPublished, type Entry } from "./db";

export type { RichTextSpan } from "./blocks";

export type PublishedWorkMeta = {
  id: string;
  title: string;
  slug: string;
  description: string;
  published: boolean;
  publishDate: string | null;
  tags: string[];
  featured: boolean;
  coverUrl: string | null;
  url: string | null;
};

export type PublishedWorkBlock = SiteBlock;

function toWorkMeta(entry: Entry): PublishedWorkMeta {
  return {
    id: entry.id,
    title: entry.title,
    slug: entry.slug,
    description: entry.summary,
    published: entry.published,
    publishDate: entry.publishDate,
    tags: entry.tags,
    featured: entry.featured,
    coverUrl: entry.coverUrl,
    url: entry.url,
  };
}

export async function getAllPublishedWorks(): Promise<PublishedWorkMeta[]> {
  return (await listPublished("work"))
    .map(toWorkMeta)
    .filter((work) => work.slug && work.title);
}

export async function getPublishedWorkBySlug(
  slug: string,
): Promise<PublishedWorkMeta | null> {
  const entry = await getPublishedBySlug("work", slug);
  return entry ? toWorkMeta(entry) : null;
}

export async function getPublishedWorkBlocks(
  workId: string,
): Promise<PublishedWorkBlock[]> {
  return toSiteBlocks(await getBody(workId));
}
