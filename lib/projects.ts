import { toSiteBlocks, type SiteBlock } from "./blocks";
import { getBody, getPublishedBySlug, listPublished, type Entry } from "./db";

export type { RichTextSpan } from "./blocks";

export type ProjectMeta = {
  id: string;
  title: string;
  slug: string;
  description: string;
  published: boolean;
  publishDate: string | null;
  tags: string[];
  featured: boolean;
  status: string | null;
  coverUrl: string | null;
};

export type ProjectBlock = SiteBlock;

function toProjectMeta(entry: Entry): ProjectMeta {
  return {
    id: entry.id,
    title: entry.title,
    slug: entry.slug,
    description: entry.summary,
    published: entry.published,
    publishDate: entry.publishDate,
    tags: entry.tags,
    featured: entry.featured,
    status: entry.status,
    coverUrl: entry.coverUrl,
  };
}

export async function getAllPublishedProjects(): Promise<ProjectMeta[]> {
  return (await listPublished("project"))
    .map(toProjectMeta)
    .filter((project) => project.slug && project.title);
}

export async function getProjectBySlug(
  slug: string,
): Promise<ProjectMeta | null> {
  const entry = await getPublishedBySlug("project", slug);
  return entry ? toProjectMeta(entry) : null;
}

export async function getProjectBlocks(
  projectId: string,
): Promise<ProjectBlock[]> {
  return toSiteBlocks(await getBody(projectId));
}
