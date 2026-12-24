"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  ADMIN_COOKIE,
  ADMIN_COOKIE_MAX_AGE,
  checkPassword,
  isAdmin,
  requireAdmin,
  sessionToken,
} from "@/lib/auth";
import {
  createEntry,
  deleteEntry,
  ENTRY_TYPES,
  getEntry,
  slugTaken,
  updateEntry,
  type EntryType,
} from "@/lib/db";
import { normalizeBlocks, type StoredBlock } from "@/lib/blocks";
import { slugify } from "@/lib/slug";
import { sendNewsletter } from "@/lib/newsletter";

/* ------------------------------------------------------------------ */
/* Login                                                                */
/* ------------------------------------------------------------------ */

export async function login(formData: FormData) {
  const attempt = String(formData.get("password") ?? "");

  if (!checkPassword(attempt)) {
    // Slow down guessing.
    await new Promise((resolve) => setTimeout(resolve, 800));
    redirect("/admin/login?error=1");
  }

  const store = await cookies();
  store.set(ADMIN_COOKIE, sessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_COOKIE_MAX_AGE,
  });
  redirect("/admin");
}

export async function logout() {
  const store = await cookies();
  store.delete(ADMIN_COOKIE);
  redirect("/admin/login");
}

/* ------------------------------------------------------------------ */
/* Saving                                                               */
/* ------------------------------------------------------------------ */

/** What the editor sends when you save. */
export type EntryDraft = {
  type: EntryType;
  title: string;
  slug: string;
  summary: string;
  body: StoredBlock[];
  coverUrl: string;
  tags: string[];
  featured: boolean;
  status: string;
  url: string;
  publishDate: string;
  published: boolean;
  showOnBlog: boolean;
  sendToNewsletter: boolean;
};

export type SaveResult =
  | { ok: true; id: string; slug: string; publishDate: string }
  | { ok: false; error: string };

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function saveEntry(
  id: string | null,
  draft: EntryDraft,
): Promise<SaveResult> {
  if (!(await isAdmin())) {
    return { ok: false, error: "You were logged out. Log in again in another tab, then save." };
  }

  const existing = id ? await getEntry(id) : null;
  if (id && !existing) return { ok: false, error: "This entry no longer exists." };

  const type = existing?.type ?? draft.type;
  if (!ENTRY_TYPES.includes(type)) return { ok: false, error: "Unknown type." };

  const title = draft.title.trim();
  if (draft.published && !title) {
    return { ok: false, error: "Add a title before publishing." };
  }

  const slug = slugify(draft.slug || title) || (existing?.slug ?? "");
  if (!slug) return { ok: false, error: "Add a title or a slug first." };
  if (await slugTaken(type, slug, existing?.id ?? null)) {
    return { ok: false, error: `Another ${type === "work" ? "published work" : type} already uses the slug "${slug}".` };
  }

  let publishDate = /^\d{4}-\d{2}-\d{2}$/.test(draft.publishDate)
    ? draft.publishDate
    : "";
  if (draft.published && !publishDate) publishDate = today();

  const tags = [
    ...new Set(draft.tags.map((t) => t.trim()).filter(Boolean)),
  ];

  const input = {
    type,
    slug,
    title,
    summary: draft.summary.trim(),
    body: normalizeBlocks(draft.body),
    coverUrl: draft.coverUrl.trim() || null,
    tags,
    featured: Boolean(draft.featured),
    status: type === "project" ? draft.status.trim() || null : null,
    url: type === "work" ? draft.url.trim() || null : null,
    publishDate: publishDate || null,
    published: Boolean(draft.published),
    showOnBlog: type === "post" ? Boolean(draft.showOnBlog) : true,
    sendToNewsletter: type === "post" ? Boolean(draft.sendToNewsletter) : false,
  };

  let savedId = existing?.id ?? "";
  if (existing) {
    await updateEntry(existing.id, input);
  } else {
    savedId = await createEntry(input);
    if (!savedId) return { ok: false, error: "Couldn't save: that slug is taken." };
  }

  revalidatePath("/", "layout");
  return { ok: true, id: savedId, slug, publishDate };
}

export async function removeEntry(id: string): Promise<{ ok: boolean }> {
  await requireAdmin();
  await deleteEntry(id);
  revalidatePath("/", "layout");
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Newsletter                                                           */
/* ------------------------------------------------------------------ */

export type NewsletterState = { message: string; ok: boolean } | null;

export async function sendNewsletterAction(
  _previous: NewsletterState,
  formData: FormData,
): Promise<NewsletterState> {
  await requireAdmin();

  try {
    const result = await sendNewsletter({
      subject: String(formData.get("subject") ?? "").trim() || undefined,
      introText: String(formData.get("introText") ?? "").trim(),
      postsCount: Math.max(1, Number(formData.get("postsCount")) || 3),
      includeNewsletterOnly: formData.get("includeNewsletterOnly") === "on",
    });

    revalidatePath("/admin");
    if (!result.success) return { ok: false, message: result.message };
    return {
      ok: true,
      message: `Sent “${result.subject}” with ${result.sent} post${result.sent === 1 ? "" : "s"}.`,
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : String(error),
    };
  }
}
