import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { ENTRY_TYPES, listAll, type EntryType } from "@/lib/db";
import { newBlockId } from "@/lib/blocks";
import EntryEditor from "../../_components/entry-editor";
import { editorSuggestions } from "../../_components/suggestions";

type PageProps = {
  searchParams: Promise<{ type?: string }>;
};

const CHOICES: Array<{ type: EntryType; letter: string; label: string; where: string; tint: string }> = [
  { type: "post", letter: "B", label: "Blog post", where: "Shows on the blog. Can go out with the newsletter.", tint: "bg-[#EEEBC9]" },
  { type: "project", letter: "P", label: "Project", where: "Shows on the projects page.", tint: "bg-tag" },
  { type: "work", letter: "W", label: "Published work", where: "Shows on the published works page.", tint: "bg-[#DDE7E3]" },
];

export default async function NewEntryPage({ searchParams }: PageProps) {
  await requireAdmin();
  const { type } = await searchParams;

  if (!ENTRY_TYPES.includes(type as EntryType)) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="mb-8 text-center font-serif text-4xl">What are you adding?</h1>
        <div className="grid gap-4 sm:grid-cols-3">
          {CHOICES.map((choice) => (
            <Link
              key={choice.type}
              href={`/admin/new?type=${choice.type}`}
              className="group rounded-[28px] bg-card p-6 shadow-[0_20px_60px_rgb(46_40_64/0.12)] transition hover:-translate-y-1"
            >
              <span className={`mb-4 grid size-12 place-items-center rounded-2xl font-serif text-2xl text-dusk ${choice.tint}`}>
                {choice.letter}
              </span>
              <span className="mb-1 block font-serif text-2xl text-dusk">{choice.label}</span>
              <span className="block text-sm leading-relaxed text-muted">{choice.where}</span>
            </Link>
          ))}
        </div>
      </main>
    );
  }

  const entries = await listAll();

  return (
    <EntryEditor
      id={null}
      newsletterSent={false}
      suggestions={editorSuggestions(entries)}
      initial={{
        type: type as EntryType,
        title: "",
        slug: "",
        summary: "",
        body: [{ id: newBlockId(), type: "paragraph", text: "" }],
        coverUrl: "",
        tags: [],
        featured: false,
        status: "",
        url: "",
        publishDate: "",
        published: false,
        showOnBlog: true,
        sendToNewsletter: false,
      }}
    />
  );
}
