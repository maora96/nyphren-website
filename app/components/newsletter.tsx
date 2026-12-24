"use client";

import { useState } from "react";

import Fireflies from "./fireflies";

type NewsletterFormProps = {
  compact?: boolean;
  /** Classes for the section around the card (its background and spacing). */
  className?: string;
};

export default function NewsletterForm({
  compact = false,
  className = "bg-mist px-6 pb-32 pt-24",
}: NewsletterFormProps) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setStatus("loading");
    setMessage("");

    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setStatus("error");
        setMessage(data.message || "Something went wrong. Please try again.");
        return;
      }

      setStatus("success");
      setMessage(data.message || "Subscribed successfully.");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("Something went wrong. Please try again.");
    }
  }

  if (compact) {
    return (
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <input
          type="email"
          name="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="your@email.com"
          required
          disabled={status === "loading"}
          aria-label="Email address"
          className="w-full rounded-full border border-dusk/15 bg-white/80 px-5 py-3 text-dusk outline-none placeholder:text-muted focus:border-violet disabled:opacity-70"
        />

        <button
          type="submit"
          disabled={status === "loading"}
          className="rounded-full bg-dusk px-6 py-3 font-medium text-butter shadow transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {status === "loading" ? "Subscribing..." : "Subscribe"}
        </button>

        {message ? (
          <p
            role="status"
            className={`mt-2 text-sm ${
              status === "success" ? "text-violet" : "text-red-700"
            }`}
          >
            {message}
          </p>
        ) : null}
      </form>
    );
  }

  return (
    <section className={className}>
      <div className="relative mx-auto max-w-[1040px] overflow-hidden rounded-[32px] bg-dusk text-white shadow-[0_24px_60px_rgb(46_40_64/0.3)]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[url(/bg-watercolor.jpg)] bg-cover bg-center opacity-40"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_right,var(--color-dusk)_35%,rgb(46_40_64/0.45))]"
        />
        <Fireflies
          positions={[
            { top: "30%", left: "72%" },
            { top: "64%", left: "86%", delay: "-3s" },
          ]}
        />

        <div className="relative grid gap-8 p-8 md:grid-cols-[1.4fr_1fr] md:items-center md:gap-12 md:p-14">
          <div>
            <p className="mb-3 text-[13px] uppercase tracking-[0.2em] text-butter">
              Newsletter
            </p>

            <h2 className="mb-3.5 font-serif text-4xl md:text-[40px]">
              Get new posts in your inbox
            </h2>

            <p className="mb-3 text-base leading-[1.7] text-white/80">
              New writing on books, the creative process and whatever else
              comes up in my mind.
            </p>

            <p className="text-sm text-white/65">
              No spam. Just occasional writing.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <input
              type="email"
              name="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              required
              disabled={status === "loading"}
              aria-label="Email address"
              className="min-h-[52px] w-full rounded-full border border-white/25 bg-white/10 px-5 text-white outline-none placeholder:text-white/60 focus:border-butter disabled:opacity-70"
            />

            <button
              type="submit"
              disabled={status === "loading"}
              className="min-h-[52px] rounded-full bg-gradient-to-r from-butter to-lavender px-6 font-medium text-dusk shadow-[0_0_30px_rgb(231_227_166/0.3)] transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {status === "loading" ? "Subscribing..." : "Subscribe"}
            </button>

            {message ? (
              <p
                role="status"
                className={`mt-1 text-sm ${
                  status === "success" ? "text-butter" : "text-red-300"
                }`}
              >
                {message}
              </p>
            ) : null}
          </form>
        </div>
      </div>
    </section>
  );
}
