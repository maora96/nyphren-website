import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getEntry, listAll } from "@/lib/db";
import { newBlockId } from "@/lib/blocks";
import EntryEditor from "../../../_components/entry-editor";
import { editorSuggestions } from "../../../_components/suggestions";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditEntryPage({ params }: PageProps) {
  await requireAdmin();
  const { id } = await params;
  const [entry, entries] = await Promise.all([getEntry(id), listAll()]);
  if (!entry) notFound();

  return (
    <EntryEditor
      // A fresh editor after each save that changes the route.
      key={entry.id}
      id={entry.id}
      newsletterSent={entry.newsletterSent}
      suggestions={editorSuggestions(entries)}
      initial={{
        type: entry.type,
        title: entry.title,
        slug: entry.slug,
        summary: entry.summary,
        body: entry.body.length
          ? entry.body
          : [{ id: newBlockId(), type: "paragraph", text: "" }],
        coverUrl: entry.coverUrl ?? "",
        tags: entry.tags,
        featured: entry.featured,
        status: entry.status ?? "",
        url: entry.url ?? "",
        publishDate: entry.publishDate ?? "",
        published: entry.published,
        showOnBlog: entry.showOnBlog,
        sendToNewsletter: entry.sendToNewsletter,
      }}
    />
  );
}
