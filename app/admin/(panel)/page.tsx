import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { ENTRY_LABELS, ENTRY_TYPES, listAll, type EntryType } from "@/lib/db";
import NewsletterPanel from "../_components/newsletter-panel";
import ImportPanel from "../_components/import-panel";

type PageProps = {
  searchParams: Promise<{ type?: string }>;
};

const FILTER_LABELS: Record<EntryType, string> = {
  post: "Blog posts",
  project: "Projects",
  work: "Published works",
};

export default async function AdminHome({ searchParams }: PageProps) {
  await requireAdmin();
  const { type } = await searchParams;
  const filter = ENTRY_TYPES.includes(type as EntryType)
    ? (type as EntryType)
    : null;

  const entries = await listAll();
  const shown = filter ? entries.filter((e) => e.type === filter) : entries;
  const queue = entries.filter(
    (e) =>
      e.type === "post" &&
      e.published &&
      e.sendToNewsletter &&
      !e.newsletterSent,
  );

  const filters: Array<[EntryType | null, string, number]> = [
    [null, "All", entries.length],
    ...ENTRY_TYPES.map(
      (t): [EntryType, string, number] => [
        t,
        FILTER_LABELS[t],
        entries.filter((e) => e.type === t).length,
      ],
    ),
  ];

  return (
    <main className="mx-auto grid max-w-7xl gap-10 px-6 py-10 lg:grid-cols-[1fr_340px]">
      <section>
        <div className="mb-6 flex items-center justify-between gap-4">
          <h1 className="font-serif text-4xl">All content</h1>
          <Link
            href="/admin/new"
            className="rounded-full bg-dusk px-6 py-2.5 font-medium text-butter transition hover:bg-dusk-mid"
          >
            New
          </Link>
        </div>

        <nav className="mb-6 flex flex-wrap gap-2" aria-label="Filter">
          {filters.map(([t, label, count]) => {
            const selected = t === filter;
            return (
              <Link
                key={label}
                href={t ? `/admin?type=${t}` : "/admin"}
                aria-current={selected ? "page" : undefined}
                className={`rounded-full border px-4 py-1.5 text-sm transition ${
                  selected
                    ? "border-dusk bg-dusk text-butter"
                    : "border-dusk/15 bg-white text-dusk hover:border-dusk/40"
                }`}
              >
                {label} <span className="opacity-60">{count}</span>
              </Link>
            );
          })}
        </nav>

        {shown.length === 0 ? (
          <div className="rounded-[28px] border border-dashed border-dusk/20 p-10 text-center text-muted">
            Nothing here yet.
          </div>
        ) : (
          <ul className="overflow-hidden rounded-[28px] bg-card shadow-[0_20px_60px_rgb(46_40_64/0.12)]">
            {shown.map((entry) => (
              <li key={entry.id} className="border-b border-dusk/[0.07] last:border-0">
                <Link
                  href={`/admin/edit/${entry.id}`}
                  className="flex items-center gap-4 px-6 py-4 transition hover:bg-mist"
                >
                  <span className="w-28 shrink-0 text-xs uppercase tracking-[0.12em] text-violet">
                    {ENTRY_LABELS[entry.type]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-serif text-lg text-dusk">
                      {entry.title || "Untitled"}
                    </span>
                    <span className="block truncate text-sm text-muted">
                      {[
                        entry.publishDate,
                        entry.type === "project" ? entry.status : null,
                        entry.featured ? "Featured" : null,
                        entry.type === "post" && !entry.showOnBlog
                          ? "Newsletter exclusive"
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs ${
                      entry.published
                        ? "bg-[#EEEBC9] text-[#4F4A1E]"
                        : "bg-tag text-tag-ink"
                    }`}
                  >
                    {entry.published ? "Published" : "Draft"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <aside className="space-y-6">
        <NewsletterPanel
          queue={queue.map((e) => ({
            id: e.id,
            title: e.title,
            exclusive: !e.showOnBlog,
          }))}
        />
        {process.env.NOTION_API_KEY ? <ImportPanel /> : null}
      </aside>
    </main>
  );
}
