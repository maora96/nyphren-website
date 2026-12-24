"use client";

import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toSiteBlocks } from "@/lib/blocks";
import { slugify } from "@/lib/slug";
import ContentBlocks from "@/app/components/content-blocks";
import BlockEditor from "./block-editor";
import { uploadImage } from "./upload";
import { removeEntry, saveEntry, type EntryDraft } from "../actions";

const TYPE_LABELS: Record<EntryDraft["type"], string> = {
  post: "Blog post",
  project: "Project",
  work: "Published work",
};

const field =
  "w-full rounded-2xl border border-dusk/15 bg-white px-4 py-2.5 text-sm text-dusk outline-none focus:border-violet focus:ring-2 focus:ring-lavender/50";
const labelStyle = "mb-1.5 block text-[12px] uppercase tracking-[0.14em] text-muted";

function publicPath(draft: EntryDraft): string {
  if (draft.type === "project") return `/projects/${draft.slug}`;
  if (draft.type === "work") return `/published-works/${draft.slug}`;
  return draft.showOnBlog ? `/blog/${draft.slug}` : `/archive/${draft.slug}`;
}

export default function EntryEditor({
  id,
  initial,
  newsletterSent,
  suggestions,
}: {
  id: string | null;
  initial: EntryDraft;
  newsletterSent: boolean;
  suggestions: { tags: string[]; statuses: string[] };
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<EntryDraft>(initial);
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(initial));
  const [slugEdited, setSlugEdited] = useState(Boolean(id));
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const initialPublished = useRef(initial.published);
  const titleRef = useRef<HTMLTextAreaElement | null>(null);

  // Grow the title box to fit long titles.
  useLayoutEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [draft.title, mode]);

  const dirty = JSON.stringify(draft) !== savedJson;
  const set = (patch: Partial<EntryDraft>) => setDraft((d) => ({ ...d, ...patch }));

  function save(published: boolean) {
    const payload: EntryDraft = { ...draft, published };
    setMessage(null);
    startTransition(async () => {
      const result = await saveEntry(id, payload);
      if (!result.ok) {
        setMessage({ ok: false, text: result.error });
        return;
      }
      const confirmed = { slug: result.slug, publishDate: result.publishDate, published };
      setSavedJson(JSON.stringify({ ...payload, ...confirmed }));
      setDraft((d) => ({ ...d, ...confirmed }));
      setSlugEdited(true);
      setMessage({
        ok: true,
        text:
          published && !initialPublished.current
            ? "Published."
            : !published && initialPublished.current
              ? "Unpublished. It's a draft again."
              : published
                ? "Saved. The site updates right away."
                : "Draft saved.",
      });
      initialPublished.current = published;
      if (!id) router.replace(`/admin/edit/${result.id}`);
      else router.refresh();
    });
  }

  // Ctrl+S saves, keeping the current published state.
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        saveRef.current(initialPublished.current);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function remove() {
    if (!id) return;
    if (!window.confirm(`Delete “${draft.title || "Untitled"}” for good?`)) return;
    startTransition(async () => {
      await removeEntry(id);
      setSavedJson(JSON.stringify(draft)); // Nothing left to lose.
      router.push("/admin");
      router.refresh();
    });
  }

  const isPublished = initialPublished.current;

  return (
    <main className="mx-auto grid max-w-7xl gap-10 px-6 py-10 lg:grid-cols-[1fr_340px]">
      {/* WRITING */}
      <section className="min-w-0">
        <div className="mb-4 flex items-center gap-3 md:pl-[52px]">
          <span className="text-[13px] uppercase tracking-[0.2em] text-violet">
            {TYPE_LABELS[draft.type]}
          </span>
          <div className="ml-auto flex rounded-full bg-white p-1 text-sm ring-1 ring-dusk/10">
            {(["write", "preview"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                aria-pressed={mode === m}
                className={`rounded-full px-4 py-1 capitalize transition ${
                  mode === m ? "bg-dusk text-butter" : "text-dusk/70 hover:text-dusk"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {mode === "write" ? (
          <>
            <textarea
              ref={titleRef}
              value={draft.title}
              onChange={(event) => {
                const title = event.target.value.replace(/\n/g, " ");
                set(slugEdited ? { title } : { title, slug: slugify(title) });
              }}
              rows={1}
              placeholder="Title"
              aria-label="Title"
              className="mb-6 block w-full resize-none overflow-hidden bg-transparent font-serif text-5xl leading-[1.1] tracking-[-0.02em] text-dusk outline-none placeholder:text-dusk/25 md:pl-[52px]"
            />
            <BlockEditor blocks={draft.body} onChange={(body) => set({ body })} />
          </>
        ) : (
          <div>
            <h1 className="mb-8 text-center font-serif text-5xl text-dusk">
              {draft.title || "Untitled"}
            </h1>
            <ContentBlocks blocks={toSiteBlocks(draft.body)} fallbackAlt={draft.title} />
          </div>
        )}
      </section>

      {/* SETTINGS */}
      <aside className="space-y-5 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto lg:pb-6">
        <div className="rounded-[28px] bg-card p-5 shadow-[0_20px_60px_rgb(46_40_64/0.12)]">
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => save(false)}
              className="flex-1 rounded-full border border-dusk/20 px-4 py-2.5 text-sm font-medium transition hover:border-dusk/50 disabled:opacity-50"
            >
              {isPublished ? "Unpublish" : "Save draft"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => save(true)}
              className="flex-1 rounded-full bg-dusk px-4 py-2.5 text-sm font-medium text-butter transition hover:bg-dusk-mid disabled:opacity-50"
            >
              {pending ? "Saving…" : isPublished ? "Save" : "Publish"}
            </button>
          </div>
          <p
            role="status"
            className={`mt-3 min-h-5 text-center text-xs ${
              message ? (message.ok ? "text-violet" : "text-[#9B3B4A]") : "text-muted"
            }`}
          >
            {message?.text ?? (dirty ? "Unsaved changes" : isPublished ? "Published" : id ? "Draft" : "Not saved yet")}
          </p>
          {isPublished && id ? (
            <a
              href={publicPath(draft)}
              target="_blank"
              rel="noreferrer"
              className="mt-1 block text-center text-xs text-violet hover:underline"
            >
              View on site ↗
            </a>
          ) : null}
        </div>

        <div className="space-y-5 rounded-[28px] bg-card p-5 shadow-[0_20px_60px_rgb(46_40_64/0.12)]">
          <CoverField value={draft.coverUrl} onChange={(coverUrl) => set({ coverUrl })} />

          <div>
            <label htmlFor="summary" className={labelStyle}>
              {draft.type === "post" ? "Excerpt" : "Description"}
            </label>
            <textarea
              id="summary"
              rows={3}
              value={draft.summary}
              onChange={(event) => set({ summary: event.target.value })}
              className={field}
            />
          </div>

          {draft.type === "project" ? (
            <div>
              <label htmlFor="status" className={labelStyle}>Status</label>
              <input
                id="status"
                list="status-options"
                value={draft.status}
                onChange={(event) => set({ status: event.target.value })}
                className={field}
              />
              <datalist id="status-options">
                {suggestions.statuses.map((s) => <option key={s} value={s} />)}
              </datalist>
            </div>
          ) : null}

          {draft.type === "work" ? (
            <div>
              <label htmlFor="url" className={labelStyle}>Link</label>
              <input
                id="url"
                type="url"
                placeholder="https://…"
                value={draft.url}
                onChange={(event) => set({ url: event.target.value })}
                className={field}
              />
            </div>
          ) : null}

          <TagsField
            tags={draft.tags}
            suggestions={suggestions.tags}
            onChange={(tags) => set({ tags })}
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="slug" className={labelStyle}>Slug</label>
              <input
                id="slug"
                value={draft.slug}
                onChange={(event) => {
                  setSlugEdited(true);
                  set({ slug: event.target.value });
                }}
                onBlur={() => set({ slug: slugify(draft.slug) })}
                className={field}
              />
            </div>
            <div>
              <label htmlFor="date" className={labelStyle}>Publish date</label>
              <input
                id="date"
                type="date"
                value={draft.publishDate}
                onChange={(event) => set({ publishDate: event.target.value })}
                className={`${field} px-3`}
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <Toggle label="Featured" checked={draft.featured} onChange={(featured) => set({ featured })} />
            {draft.type === "post" ? (
              <>
                <Toggle label="Show on blog" checked={draft.showOnBlog} onChange={(showOnBlog) => set({ showOnBlog })} />
                <Toggle
                  label="Send to newsletter"
                  checked={draft.sendToNewsletter}
                  onChange={(sendToNewsletter) => set({ sendToNewsletter })}
                />
              </>
            ) : null}
          </div>

          {draft.type === "post" ? (
            <p className="rounded-2xl bg-mist px-4 py-3 text-xs leading-relaxed text-muted">
              {newsletterSent
                ? "Already sent with the newsletter."
                : draft.sendToNewsletter && !draft.showOnBlog
                  ? "Newsletter exclusive: subscribers get it by email and in the archive. It won't show on the blog."
                  : draft.sendToNewsletter
                    ? "Goes out with the next newsletter once it's published. Send it from All content."
                    : !draft.showOnBlog
                      ? "Hidden from the blog and not going to the newsletter."
                      : "Shows on the blog only."}
            </p>
          ) : null}
        </div>

        {id ? (
          <button
            type="button"
            onClick={remove}
            disabled={pending}
            className="w-full rounded-full px-4 py-2 text-sm text-[#9B3B4A] transition hover:bg-[#9B3B4A]/10 disabled:opacity-50"
          >
            Delete {TYPE_LABELS[draft.type].toLowerCase()}
          </button>
        ) : null}
      </aside>
    </main>
  );
}

/* ------------------------------------------------------------------ */

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
      {label}
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="relative h-6 w-11 shrink-0 rounded-full bg-dusk/15 transition peer-checked:bg-violet peer-focus-visible:ring-2 peer-focus-visible:ring-lavender after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5"
      />
    </label>
  );
}

function TagsField({
  tags,
  suggestions,
  onChange,
}: {
  tags: string[];
  suggestions: string[];
  onChange: (tags: string[]) => void;
}) {
  const [input, setInput] = useState("");

  function add(raw: string) {
    const tag = raw.trim().replace(/,$/, "").trim();
    if (tag && !tags.includes(tag)) onChange([...tags, tag]);
    setInput("");
  }

  return (
    <div>
      <label htmlFor="tags" className={labelStyle}>Tags</label>
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-dusk/15 bg-white p-2 focus-within:border-violet focus-within:ring-2 focus-within:ring-lavender/50">
        {tags.map((tag) => (
          <span key={tag} className="flex items-center gap-1 rounded-full bg-tag py-0.5 pl-3 pr-1.5 text-[13px] text-tag-ink">
            {tag}
            <button
              type="button"
              aria-label={`Remove tag ${tag}`}
              onClick={() => onChange(tags.filter((t) => t !== tag))}
              className="grid size-4 place-items-center rounded-full hover:bg-dusk/10"
            >
              ×
            </button>
          </span>
        ))}
        <input
          id="tags"
          list="tag-options"
          value={input}
          onChange={(event) => {
            const value = event.target.value;
            if (value.endsWith(",")) add(value);
            else setInput(value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              add(input);
            } else if (event.key === "Backspace" && !input && tags.length) {
              onChange(tags.slice(0, -1));
            }
          }}
          onBlur={() => input && add(input)}
          placeholder={tags.length ? "" : "Type, then Enter"}
          className="min-w-24 flex-1 bg-transparent px-1 py-0.5 text-sm outline-none"
        />
        <datalist id="tag-options">
          {suggestions.filter((s) => !tags.includes(s)).map((s) => <option key={s} value={s} />)}
        </datalist>
      </div>
    </div>
  );
}

function CoverField({
  value,
  onChange,
}: {
  value: string;
  onChange: (url: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try {
      onChange(await uploadImage(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const picker = (label: string) => (
    <label className="cursor-pointer text-sm text-violet hover:underline">
      {busy ? "Uploading…" : label}
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        disabled={busy}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
          event.target.value = "";
        }}
      />
    </label>
  );

  return (
    <div>
      <span className={labelStyle}>Cover image</span>
      {value ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="" className="mb-2 block max-h-56 w-full rounded-2xl object-cover" />
          <div className="flex gap-4">
            {picker("Replace")}
            <button type="button" onClick={() => onChange("")} className="text-sm text-muted hover:text-[#9B3B4A]">
              Remove
            </button>
          </div>
        </>
      ) : (
        <div
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            const file = event.dataTransfer.files[0];
            if (file) void upload(file);
          }}
          className="rounded-2xl border-2 border-dashed border-dusk/15 bg-mist/60 px-4 py-5 text-center"
        >
          {picker("Upload a cover")}
          <p className="mt-1 text-xs text-muted">or drop an image here</p>
        </div>
      )}
      {error ? <p role="alert" className="mt-2 text-xs text-[#9B3B4A]">{error}</p> : null}
    </div>
  );
}
