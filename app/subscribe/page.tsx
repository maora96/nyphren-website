import Link from "next/link";
import NewsletterForm from "../components/newsletter";
import PageHero from "../components/page-hero";
import Footer from "../components/footer";

export default function SubscribePage() {
  return (
    <main className="flex min-h-screen flex-col bg-dusk font-sans text-white">
      <PageHero>
        <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-6 pb-32 pt-20 md:pt-28 lg:grid-cols-[1.05fr_0.95fr]">
          {/* LEFT */}
          <div className="max-w-2xl">
            <p className="mb-5 text-[13px] uppercase tracking-[0.2em] text-butter">
              Newsletter
            </p>

            <h1 className="mb-6 font-serif text-5xl leading-[1.05] tracking-[-0.025em] text-white [text-shadow:0_4px_40px_rgb(0_0_0/0.4)] md:text-7xl">
              get new posts
              <br />
              <em className="text-butter">in your inbox</em>
            </h1>

            <p className="max-w-xl font-serif text-xl italic leading-relaxed text-white/80">
              Occasional writing on books, the creative process and whatever
              else comes up in my mind.
            </p>

            <div className="mt-8 flex flex-wrap gap-2 text-[13px]">
              {["blog updates", "creative process", "no spam"].map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-white/15 bg-white/[0.12] px-3.5 py-1 text-white"
                >
                  {tag}
                </span>
              ))}
            </div>

            <p className="mt-8 text-sm text-white/60">
              Prefer browsing first? Visit the{" "}
              <Link
                href="/blog"
                className="text-butter underline decoration-butter/40 underline-offset-4 hover:decoration-butter"
              >
                blog
              </Link>
              .
            </p>
          </div>

          {/* RIGHT */}
          <div className="relative overflow-hidden rounded-[28px] bg-card p-8 text-dusk shadow-[0_0_0_1px_rgb(231_227_166/0.4),0_0_60px_rgb(231_227_166/0.2),0_30px_70px_rgb(0_0_0/0.35)] md:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[url(/bg-paper-texture.avif)] bg-cover opacity-5 mix-blend-multiply"
            />
            <div className="relative">
              <p className="mb-3 text-[13px] uppercase tracking-[0.2em] text-violet">
                Subscribe
              </p>
              <h2 className="mb-4 font-serif text-4xl text-dusk">Newsletter</h2>
              <p className="mb-8 text-[15px] leading-8 text-body">
                New posts are sent by email on the week they are posted.
              </p>
              <NewsletterForm compact />
            </div>
          </div>
        </section>
      </PageHero>

      <div className="mt-auto">
        <Footer />
      </div>
    </main>
  );
}
