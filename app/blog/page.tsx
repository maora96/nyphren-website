import Link from "next/link";
import { getAllPublishedPosts } from "@/lib/blog";
import NewsletterForm from "../components/newsletter";
import PageHero, { HeroText } from "../components/page-hero";
import Fireflies from "../components/fireflies";
import Footer from "../components/footer";
export const revalidate = 60;
export default async function BlogPage() {
  const posts = await getAllPublishedPosts();
  const featuredPost = posts.find((post) => post.featured) ?? posts[0];
  const otherPosts = posts.filter((post) => post.id !== featuredPost?.id);

  return (
    <main className="min-h-screen bg-mist font-sans text-dusk">
      <PageHero>
        <HeroText
          eyebrow="Blog"
          title={
            <>
              My thoughts
              <br />
              <em className="text-butter">on a bajillion things</em>
            </>
          }
          subtitle="Mostly on writing, games and storytelling in general"
        />
      </PageHero>

      {/* FEATURED POST */}
      {featuredPost && (
        <section className="bg-[linear-gradient(to_bottom,var(--color-dusk)_120px,var(--color-mist)_120px)] px-6">
          <Link
            href={`/blog/${featuredPost.slug}`}
            className="relative mx-auto -mt-[120px] grid max-w-[1040px] overflow-hidden rounded-[28px] bg-card shadow-[0_30px_80px_rgb(46_40_64/0.3)] transition duration-300 hover:-translate-y-1 md:grid-cols-2"
          >
            <div className="relative min-h-[260px] overflow-hidden md:min-h-[340px]">
              {featuredPost.coverUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={featuredPost.coverUrl}
                  alt={featuredPost.title}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <>
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[url(/bg-watercolor.jpg)] bg-cover bg-center"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[linear-gradient(135deg,rgb(185_168_224/0.55),rgb(46_40_64/0.55))]"
                  />
                  <Fireflies
                    positions={[
                      { top: "40%", left: "30%" },
                      { top: "62%", left: "70%", delay: "-3s" },
                    ]}
                  />
                </>
              )}
            </div>

            <div className="relative flex flex-col justify-center p-8 md:px-13 md:py-14">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[url(/bg-paper-texture.avif)] bg-cover opacity-5 mix-blend-multiply"
              />
              <p className="relative mb-3.5 text-[13px] uppercase tracking-[0.2em] text-violet">
                Featured Post
              </p>
              <h2 className="relative mb-4 font-serif text-5xl leading-none md:text-[56px]">
                {featuredPost.title}
              </h2>
              <p className="relative mb-7 font-serif text-xl italic leading-normal text-body">
                {featuredPost.excerpt}
              </p>
              <PostMeta
                tags={featuredPost.tags}
                date={featuredPost.publishDate}
              />
            </div>
          </Link>
        </section>
      )}

      {/* POSTS */}
      <section className="px-6 pb-8 pt-20">
        <div className="mx-auto max-w-[1040px]">
          <div className="mb-10 flex items-center gap-6">
            <h2 className="font-serif text-4xl md:text-[44px]">Latest posts</h2>
            <div aria-hidden="true" className="h-px flex-1 bg-dusk/15" />
          </div>

          {otherPosts.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2">
              {otherPosts.map((post) => (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="flex flex-col gap-3 rounded-3xl border border-dusk/5 bg-card p-9 shadow-[0_14px_36px_rgb(46_40_64/0.08)] transition duration-300 hover:-translate-y-1"
                >
                  <h3 className="font-serif text-[34px] leading-tight">
                    {post.title}
                  </h3>
                  <p className="text-base leading-[1.7] text-body">
                    {post.excerpt}
                  </p>
                  <PostMeta
                    tags={post.tags}
                    date={post.publishDate}
                    className="mt-2"
                  />
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-5 rounded-[28px] border-[1.5px] border-dashed border-violet/35 px-6 py-[72px] text-center">
              <svg
                aria-hidden="true"
                width="120"
                height="24"
                viewBox="0 0 120 24"
                fill="none"
              >
                <circle cx="20" cy="12" r="3" fill="#B9A8E0" />
                <circle cx="60" cy="12" r="4" fill="#E7E3A6" stroke="#66548F" />
                <circle cx="100" cy="12" r="3" fill="#B9A8E0" />
              </svg>
              <p className="font-serif text-2xl italic text-body">
                No other posts yet, stay tuned!
              </p>
            </div>
          )}
        </div>
      </section>

      <NewsletterForm />

      <Footer />
    </main>
  );
}

function PostMeta({
  tags,
  date,
  className = "",
}: {
  tags: string[];
  date: string | null;
  className?: string;
}) {
  return (
    <div
      className={`relative flex flex-wrap items-center gap-2.5 text-[13px] text-muted ${className}`}
    >
      {tags.map((tag) => (
        <span key={tag} className="rounded-full bg-tag px-3 py-1 text-tag-ink">
          {tag}
        </span>
      ))}
      {date ? <span>{date}</span> : null}
    </div>
  );
}
