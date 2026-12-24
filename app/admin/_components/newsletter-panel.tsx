"use client";

import { useActionState } from "react";
import { sendNewsletterAction, type NewsletterState } from "../actions";

type QueuedPost = { id: string; title: string; exclusive: boolean };

const field =
  "w-full rounded-2xl border border-dusk/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-violet focus:ring-2 focus:ring-lavender/50";

export default function NewsletterPanel({ queue }: { queue: QueuedPost[] }) {
  const [state, action, pending] = useActionState<NewsletterState, FormData>(
    sendNewsletterAction,
    null,
  );

  return (
    <section className="rounded-[28px] bg-card p-6 shadow-[0_20px_60px_rgb(46_40_64/0.12)]">
      <h2 className="mb-1 font-serif text-2xl">Newsletter</h2>
      <p className="mb-4 text-sm text-muted">
        Published posts with “Send to newsletter” on that haven&apos;t gone out
        yet.
      </p>

      {queue.length === 0 ? (
        <p className="rounded-2xl bg-mist px-4 py-3 text-sm text-muted">
          Nothing waiting to be sent.
        </p>
      ) : (
        <ul className="mb-5 space-y-1.5 text-sm">
          {queue.map((post) => (
            <li key={post.id} className="flex items-baseline gap-2">
              <span className="text-violet">✦</span>
              <span className="flex-1">{post.title}</span>
              {post.exclusive ? (
                <span className="rounded-full bg-tag px-2 py-0.5 text-[11px] text-tag-ink">
                  exclusive
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {queue.length > 0 ? (
        <form
          action={action}
          onSubmit={(event) => {
            if (!window.confirm("Send the newsletter to all subscribers now?")) {
              event.preventDefault();
            }
          }}
          className="space-y-3"
        >
          <input
            name="subject"
            placeholder="Subject (default: New writing from nyphren ✦)"
            className={field}
          />
          <textarea
            name="introText"
            rows={3}
            placeholder="Intro text (optional)"
            className={field}
          />
          <div className="flex items-center gap-3 text-sm">
            <label htmlFor="postsCount">Up to</label>
            <input
              id="postsCount"
              name="postsCount"
              type="number"
              min={1}
              defaultValue={3}
              className={`${field} w-20`}
            />
            <span>posts</span>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="includeNewsletterOnly"
              defaultChecked
              className="size-4 accent-violet"
            />
            Include newsletter exclusives
          </label>
          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-full bg-gradient-to-r from-butter to-lavender px-6 py-2.5 font-medium text-dusk transition hover:opacity-90 disabled:opacity-50"
          >
            {pending ? "Sending…" : "Send newsletter"}
          </button>
        </form>
      ) : null}

      {state ? (
        <p
          role="status"
          className={`mt-4 text-sm ${state.ok ? "text-violet" : "text-[#9B3B4A]"}`}
        >
          {state.message}
        </p>
      ) : null}
    </section>
  );
}
