import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getNewsletterArchivePosts } from "@/lib/blog";
import PageHero, { HeroText } from "@/app/components/page-hero";
import Footer from "@/app/components/footer";

export const revalidate = 60;

export default async function NewsletterArchivePage() {
  const cookieStore = await cookies();
  const accessCookie = cookieStore.get("newsletter_access")?.value;

  if (
    !process.env.NEWSLETTER_ARCHIVE_KEY ||
    accessCookie !== process.env.NEWSLETTER_ARCHIVE_KEY
  ) {
    redirect("/subscribe");
  }

  const posts = await getNewsletterArchivePosts();

  return (
    <main className="min-h-screen bg-mist font-sans text-dusk">
      <PageHero>
        <HeroText
          eyebrow="Subscriber archive"
          title="newsletter exclusives"
          subtitle="Writing that lives outside the public blog."
        />
      </PageHero>

      <section className="relative bg-[linear-gradient(to_bottom,var(--color-dusk)_120px,var(--color-mist)_120px)] px-6 pb-32">
        <div className="mx-auto -mt-[120px] grid max-w-5xl gap-8">
          {posts.map((post: any) => (
            <Link
              key={post.id}
              href={`/archive/${post.slug}`}
              className="group relative block overflow-hidden rounded-[28px] bg-card p-8 shadow-[0_30px_80px_rgb(46_40_64/0.25)] transition duration-300 hover:-translate-y-1 md:p-10"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[url(/bg-paper-texture.avif)] bg-cover opacity-5 mix-blend-multiply"
              />
              <article className="relative">
                <span className="mb-5 inline-block rounded-full bg-tag px-3.5 py-1 text-[13px] text-tag-ink">
                  Newsletter exclusive
                </span>

                <h2 className="mb-3 font-serif text-3xl leading-tight text-dusk md:text-4xl">
                  {post.title}
                </h2>

                {post.publishDate ? (
                  <p className="mb-4 text-sm text-muted">{post.publishDate}</p>
                ) : null}

                <p className="text-[16px] leading-8 text-body">{post.excerpt}</p>

                <p className="mt-6 text-sm font-medium text-violet">
                  Read full post{" "}
                  <span className="inline-block transition group-hover:translate-x-1">
                    →
                  </span>
                </p>
              </article>
            </Link>
          ))}
        </div>
      </section>

      <Footer />
    </main>
  );
}
