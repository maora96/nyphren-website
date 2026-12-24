import { neon } from "@neondatabase/serverless";
import { normalizeBlocks, type StoredBlock } from "./blocks";

/** The three kinds of things the site publishes. */
export type EntryType = "post" | "project" | "work";

export const ENTRY_TYPES: EntryType[] = ["post", "project", "work"];

export const ENTRY_LABELS: Record<EntryType, string> = {
  post: "Blog post",
  project: "Project",
  work: "Published work",
};

export type Entry = {
  id: string;
  type: EntryType;
  slug: string;
  title: string;
  /** Excerpt for posts, description for projects and published works. */
  summary: string;
  body: StoredBlock[];
  coverUrl: string | null;
  tags: string[];
  featured: boolean;
  /** Projects only. */
  status: string | null;
  /** Published works only. */
  url: string | null;
  /** YYYY-MM-DD */
  publishDate: string | null;
  published: boolean;
  /** Posts only: false makes it a newsletter exclusive. */
  showOnBlog: boolean;
  sendToNewsletter: boolean;
  newsletterSent: boolean;
  updatedAt: string;
};

let client: ReturnType<typeof neon> | null = null;

export function sql() {
  if (!client) {
    // Vercel names it STORAGE_DATABASE_URL in production and preview.
    const url =
      process.env.DATABASE_URL ?? process.env.STORAGE_DATABASE_URL;
    if (!url) throw new Error("Missing DATABASE_URL");
    client = neon(url);
  }
  return client;
}

let schemaReady: Promise<void> | null = null;

/** Creates the table the first time the site talks to the database. */
export function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const db = sql();
      await db`
        create table if not exists entries (
          id uuid primary key default gen_random_uuid(),
          type text not null check (type in ('post', 'project', 'work')),
          slug text not null,
          title text not null default '',
          summary text not null default '',
          body jsonb not null default '[]'::jsonb,
          cover_url text,
          tags text[] not null default '{}',
          featured boolean not null default false,
          status text,
          url text,
          publish_date text,
          published boolean not null default false,
          show_on_blog boolean not null default true,
          send_to_newsletter boolean not null default false,
          newsletter_sent boolean not null default false,
          notion_id text unique,
          created_at timestamptz not null default now(),
          updated_at timestamptz not null default now(),
          unique (type, slug)
        )
      `;
    })().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  return schemaReady;
}

type Row = Record<string, unknown>;

function toEntry(row: Row): Entry {
  return {
    id: String(row.id),
    type: row.type as EntryType,
    slug: String(row.slug ?? ""),
    title: String(row.title ?? ""),
    summary: String(row.summary ?? ""),
    body: normalizeBlocks(row.body),
    coverUrl: (row.cover_url as string | null) ?? null,
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
    featured: Boolean(row.featured),
    status: (row.status as string | null) || null,
    url: (row.url as string | null) || null,
    publishDate: (row.publish_date as string | null) || null,
    published: Boolean(row.published),
    showOnBlog: Boolean(row.show_on_blog),
    sendToNewsletter: Boolean(row.send_to_newsletter),
    newsletterSent: Boolean(row.newsletter_sent),
    updatedAt:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at ?? ""),
  };
}

async function rows(query: Promise<unknown>): Promise<Entry[]> {
  const result = (await query) as Row[];
  return result.map(toEntry);
}

/* ------------------------------------------------------------------ */
/* Reading                                                              */
/* ------------------------------------------------------------------ */

/** Published entries of one type, newest first. */
export async function listPublished(type: EntryType): Promise<Entry[]> {
  await ensureSchema();
  return rows(sql()`
    select * from entries
    where type = ${type} and published = true
    order by publish_date desc nulls last, created_at desc
  `);
}

export async function getPublishedBySlug(
  type: EntryType,
  slug: string,
): Promise<Entry | null> {
  await ensureSchema();
  const [entry] = await rows(sql()`
    select * from entries
    where type = ${type} and slug = ${slug} and published = true
    limit 1
  `);
  return entry ?? null;
}

export async function getBody(id: string): Promise<StoredBlock[]> {
  await ensureSchema();
  const result = (await sql()`
    select body from entries where id = ${id} limit 1
  `) as Row[];
  return normalizeBlocks(result[0]?.body);
}

/** Everything, drafts included, for the editor's list. */
export async function listAll(): Promise<Entry[]> {
  await ensureSchema();
  return rows(sql()`
    select * from entries
    order by updated_at desc
  `);
}

export async function getEntry(id: string): Promise<Entry | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  await ensureSchema();
  const [entry] = await rows(sql()`
    select * from entries where id = ${id} limit 1
  `);
  return entry ?? null;
}

/* ------------------------------------------------------------------ */
/* Writing                                                              */
/* ------------------------------------------------------------------ */

export type EntryInput = Omit<
  Entry,
  "id" | "updatedAt" | "newsletterSent"
> & { newsletterSent?: boolean; notionId?: string | null };

export async function createEntry(input: EntryInput): Promise<string> {
  await ensureSchema();
  const result = (await sql()`
    insert into entries (
      type, slug, title, summary, body, cover_url, tags, featured, status,
      url, publish_date, published, show_on_blog, send_to_newsletter,
      newsletter_sent, notion_id
    ) values (
      ${input.type}, ${input.slug}, ${input.title}, ${input.summary},
      ${JSON.stringify(input.body)}::jsonb, ${input.coverUrl}, ${input.tags},
      ${input.featured}, ${input.status}, ${input.url}, ${input.publishDate},
      ${input.published}, ${input.showOnBlog}, ${input.sendToNewsletter},
      ${input.newsletterSent ?? false}, ${input.notionId ?? null}
    )
    on conflict do nothing
    returning id
  `) as Row[];
  return result[0] ? String(result[0].id) : "";
}

export async function updateEntry(id: string, input: EntryInput) {
  await ensureSchema();
  await sql()`
    update entries set
      slug = ${input.slug},
      title = ${input.title},
      summary = ${input.summary},
      body = ${JSON.stringify(input.body)}::jsonb,
      cover_url = ${input.coverUrl},
      tags = ${input.tags},
      featured = ${input.featured},
      status = ${input.status},
      url = ${input.url},
      publish_date = ${input.publishDate},
      published = ${input.published},
      show_on_blog = ${input.showOnBlog},
      send_to_newsletter = ${input.sendToNewsletter},
      updated_at = now()
    where id = ${id}
  `;
}

export async function deleteEntry(id: string) {
  await ensureSchema();
  await sql()`delete from entries where id = ${id}`;
}

export async function slugTaken(
  type: EntryType,
  slug: string,
  exceptId: string | null,
): Promise<boolean> {
  await ensureSchema();
  const result = (await sql()`
    select id from entries
    where type = ${type} and slug = ${slug}
      and (${exceptId}::uuid is null or id <> ${exceptId}::uuid)
    limit 1
  `) as Row[];
  return result.length > 0;
}

export async function markNewsletterSent(id: string) {
  await ensureSchema();
  await sql()`update entries set newsletter_sent = true where id = ${id}`;
}

/** Blog posts waiting to go out with the newsletter. */
export async function listNewsletterQueue(): Promise<Entry[]> {
  await ensureSchema();
  return rows(sql()`
    select * from entries
    where type = 'post' and published = true
      and send_to_newsletter = true and newsletter_sent = false
    order by publish_date desc nulls last, created_at desc
  `);
}
