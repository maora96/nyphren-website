import Image from "next/image";
import Link from "next/link";
import {
  getAllPublishedPosts,
  getPageBlocks,
  calculateReadingTimeFromBlocks,
} from "@/lib/blog";
import { getAllPublishedProjects } from "@/lib/projects";
import NewsletterForm from "./components/newsletter";
import PageHero from "./components/page-hero";
import Fireflies from "./components/fireflies";
import TreeLine from "./components/tree-line";
import Footer from "./components/footer";
export const revalidate = 60;

export default async function Home() {
  const latestPostsRaw = (await getAllPublishedPosts()).slice(0, 3);

  const latestPosts = await Promise.all(
    latestPostsRaw.map(async (post) => {
      const blocks = await getPageBlocks(post.id);
      const readTime = calculateReadingTimeFromBlocks(blocks);

      return {
        ...post,
        readTime,
      };
    }),
  );
  const latestProjects = (await getAllPublishedProjects()).slice(0, 3);

  const featuredProject =
    latestProjects.find((project) => project.featured) ?? latestProjects[0];

  const sideProjects = latestProjects
    .filter((project) => project.id !== featuredProject?.id)
    .slice(0, 2);

  const [firstPost, ...otherPosts] = latestPosts;

  return (
    <main className="relative bg-dusk font-sans text-white">
      {/* HERO */}
      <PageHero>
        <section className="px-6 pb-48 pt-32 text-center md:pb-52 md:pt-44">
          <h1 className="mx-auto mb-7 max-w-4xl font-serif text-5xl leading-[1.05] tracking-[-0.025em] [text-shadow:0_4px_40px_rgb(0_0_0/0.45)] md:text-7xl lg:text-[92px]">
            fantasy writer, artist <em className="text-butter">&amp;</em>{" "}
            developer
          </h1>
          <p className="mb-12 font-serif text-[22px] italic text-white/80">
            but mostly just tired
          </p>
          <Link
            href="/blog"
            className="inline-block rounded-full bg-gradient-to-r from-butter to-lavender px-10 py-4 font-medium text-dusk shadow-[0_0_0_6px_rgb(231_227_166/0.12),0_0_40px_rgb(231_227_166/0.35)] transition hover:scale-105"
          >
            Read my writing
          </Link>
        </section>
      </PageHero>

      {/* FEATURED PROJECT */}
      {featuredProject && (
        <section className="relative -mt-20 px-6 pb-28">
          <div className="relative mx-auto max-w-[1040px] overflow-hidden rounded-[28px] bg-[url(/bg-texture.avif)] bg-cover bg-center shadow-[0_30px_80px_rgb(0_0_0/0.45)]">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(135deg,rgb(102_84_143/0.55),rgb(46_40_64/0.6))]"
            />
            <div className="relative p-5 md:p-12">
              <div className="grid items-center gap-10 rounded-[20px] border border-white/50 bg-mist/85 p-8 backdrop-blur-md md:grid-cols-[1fr_auto] md:gap-12 md:p-11">
                <div>
                  <p className="mb-3.5 text-[13px] uppercase tracking-[0.2em] text-violet">
                    Featured Project
                  </p>

                  <h2 className="mb-4 font-serif text-4xl leading-[1.05] text-dusk md:text-[44px]">
                    {featuredProject.title}
                  </h2>

                  <p className="mb-5 font-serif text-xl italic leading-normal text-body">
                    {featuredProject.description}
                  </p>

                  <div className="mb-7 flex flex-wrap gap-2 text-[13px]">
                    {featuredProject.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-tag px-3 py-1 text-tag-ink"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <Link
                    href={`/projects/${featuredProject.slug}`}
                    className="inline-block rounded-full bg-dusk px-7 py-3 text-butter transition hover:scale-105"
                  >
                    More
                  </Link>
                </div>

                {featuredProject.coverUrl ? (
                  <div className="mx-auto rounded-full bg-dusk p-2.5 shadow-[0_0_0_2px_rgb(231_227_166/0.7),0_0_50px_rgb(231_227_166/0.45)]">
                    <div className="relative h-56 w-56 overflow-hidden rounded-full md:h-[260px] md:w-[260px]">
                      <Image
                        src={featuredProject.coverUrl}
                        alt={featuredProject.title}
                        fill
                        className="object-cover object-[center_20%]"
                        unoptimized
                      />
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </section>
      )}

      <TreeLine fill="var(--color-mist)" />

      {/* ABOUT */}
      <section className="bg-mist px-6 pb-28 pt-16 text-dusk">
        <div className="mx-auto grid max-w-6xl items-center gap-14 md:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="mb-3 text-[13px] uppercase tracking-[0.2em] text-violet">
              About Me
            </p>

            <h2 className="mb-6 font-serif text-5xl leading-[1.1] md:text-[56px]">
              nemo <em className="text-violet">aka</em> nyphren{" "}
              <em className="text-violet">aka</em> ren
            </h2>

            <p className="mb-5 max-w-2xl text-[19px] leading-[1.7] text-body">
              I’m a writer drawn to complex platonic relationships, weird
              magic and worlds, and forest creatures. I like creating things
              that sit somewhere between art, code, and writing.
            </p>

            <p className="mb-8 max-w-2xl text-[15px] leading-[1.8] text-muted">
              Sometimes that becomes a little interactive game, sometimes a
              short story, sometimes a novel I will probably take a decade to
              write.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-[18px] bg-white p-5 shadow-[0_8px_24px_rgb(46_40_64/0.08)]">
                <p className="mb-1.5 text-[13px] uppercase tracking-[0.1em] text-violet">
                  Writing
                </p>
                <p className="text-[15px] leading-relaxed text-body">
                  fantasy, post-apocalyptic settings and complicated
                  relationships
                </p>
              </div>

              <div className="rounded-[18px] bg-white p-5 shadow-[0_8px_24px_rgb(46_40_64/0.08)]">
                <p className="mb-1.5 text-[13px] uppercase tracking-[0.1em] text-violet">
                  Games
                </p>
                <p className="text-[15px] leading-relaxed text-body">
                  interactive fiction, small visual novels, sometimes stuff
                  in-between
                </p>
              </div>
            </div>
          </div>

          <div className="relative flex justify-center">
            <div
              aria-hidden="true"
              className="absolute left-1/2 top-1/2 h-[440px] w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgb(185_168_224/0.45),transparent_65%)]"
            />
            <Image
              src="/icon-ren.jpg"
              alt="Pencil sketch of a sleeping figure wrapped in leafy branches"
              width={360}
              height={360}
              className="relative h-auto w-full max-w-[360px] rounded-t-full rounded-b-3xl object-cover mix-blend-multiply shadow-[0_20px_50px_rgb(46_40_64/0.18)]"
            />
          </div>
        </div>
      </section>

      {/* BLOG PREVIEW */}
      <section className="bg-mist px-6 pb-4 text-dusk">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-serif text-4xl md:text-[44px]">
              Latest Writings
            </h2>

            <Link
              href="/blog"
              className="rounded-full bg-violet px-5 py-3 text-sm text-white transition hover:opacity-90"
            >
              View all posts
            </Link>
          </div>

          {firstPost ? (
            <div className="grid gap-6">
              <Link
                href={`/blog/${firstPost.slug}`}
                className="relative flex flex-wrap items-end gap-x-12 gap-y-6 overflow-hidden rounded-3xl border border-dusk/5 bg-card p-8 shadow-[0_16px_40px_rgb(46_40_64/0.1)] transition duration-300 hover:-translate-y-1 md:p-12"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[url(/bg-paper-texture.avif)] bg-cover opacity-10 mix-blend-multiply"
                />
                <div className="relative min-w-0 flex-[999_1_420px]">
                  <h3 className="mb-3 font-serif text-5xl leading-none md:text-[64px]">
                    {firstPost.title}
                  </h3>
                  <p className="text-lg leading-relaxed text-body">
                    {firstPost.excerpt}
                  </p>
                </div>
                <PostMeta
                  tags={firstPost.tags}
                  date={firstPost.publishDate}
                  readTime={firstPost.readTime}
                  className="relative flex-[1_1_200px] md:justify-end"
                />
              </Link>

              {otherPosts.length > 0 ? (
                <div className="grid gap-6 md:grid-cols-2">
                  {otherPosts.map((post) => (
                    <Link
                      key={post.id}
                      href={`/blog/${post.slug}`}
                      className="flex flex-col gap-3 rounded-3xl border border-dusk/5 bg-card p-8 shadow-[0_14px_36px_rgb(46_40_64/0.08)] transition duration-300 hover:-translate-y-1"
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
                        readTime={post.readTime}
                        className="mt-2"
                      />
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
          ) : (
            <p className="font-serif text-2xl italic text-body">
              No posts yet, stay tuned!
            </p>
          )}
        </div>
      </section>

      <NewsletterForm />

      <TreeLine
        fill="var(--color-dusk-light)"
        variant="b"
        className="bg-mist"
      />

      {/* PROJECTS */}
      <section className="relative overflow-hidden bg-[linear-gradient(to_bottom,var(--color-dusk-light),var(--color-dusk-mid)_55%,var(--color-dusk))] px-6 pb-32 pt-24">
        <Fireflies
          positions={[
            { top: "12%", left: "8%" },
            { top: "24%", left: "90%", delay: "-2s" },
            { top: "70%", left: "4%", delay: "-4s" },
          ]}
        />
        <div className="relative mx-auto max-w-6xl">
          <div className="mb-16 text-center">
            <p className="mb-3 text-[13px] uppercase tracking-[0.2em] text-butter">
              Projects
            </p>
            <h2 className="mx-auto mb-4 max-w-3xl font-serif text-4xl leading-[1.1] md:text-[56px]">
              Short stories, interactive fiction,{" "}
              <em>novels in progress</em>
            </h2>
            <p className="font-serif text-[19px] italic text-white/80">
              And sometimes some DND musings too
            </p>
          </div>

          {featuredProject && (
            <div className="grid gap-6 lg:grid-cols-[1.4fr_0.9fr]">
              {/* FEATURED PROJECT CARD */}
              <article className="grid items-center gap-9 rounded-[32px] border border-butter/30 bg-white/[0.07] p-8 shadow-[0_20px_60px_rgb(0_0_0/0.3),inset_0_0_60px_rgb(231_227_166/0.06)] backdrop-blur-md md:grid-cols-[1fr_auto] md:p-10">
                <div>
                  <p className="mb-3 text-xs uppercase tracking-[0.2em] text-butter">
                    Featured Project
                  </p>

                  <h3 className="mb-4 font-serif text-4xl leading-[1.05] md:text-[40px]">
                    {featuredProject.title}
                  </h3>

                  <p className="mb-5 text-[15px] leading-[1.8] text-white/80">
                    {featuredProject.description}
                  </p>

                  <div className="mb-7 flex flex-wrap gap-2 text-xs">
                    {featuredProject.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-white/[0.12] px-3 py-1 text-white/85"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <Link
                    href={`/projects/${featuredProject.slug}`}
                    className="inline-block rounded-full bg-butter px-6 py-3 text-sm text-dusk shadow-[0_0_24px_rgb(231_227_166/0.35)] transition hover:opacity-90"
                  >
                    Explore project
                  </Link>
                </div>

                {featuredProject.coverUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={featuredProject.coverUrl}
                    alt={featuredProject.title}
                    className="mx-auto h-[282px] w-[250px] rounded-[20px] object-cover shadow-[0_0_0_1px_rgb(231_227_166/0.4),0_20px_50px_rgb(0_0_0/0.4)]"
                  />
                ) : null}
              </article>

              {/* SIDE PROJECTS */}
              <div className="grid gap-6">
                {sideProjects.map((project) => (
                  <article
                    key={project.id}
                    className="group rounded-[28px] border border-white/[0.12] bg-white/[0.06] p-7 backdrop-blur-md"
                  >
                    <p className="mb-2 text-xs uppercase tracking-[0.18em] text-butter">
                      {project.status ?? "Project"}
                    </p>

                    <h3 className="mb-3 font-serif text-[28px]">
                      {project.title}
                    </h3>

                    <p className="mb-4 text-sm leading-[1.8] text-white/75">
                      {project.description}
                    </p>

                    <Link
                      href={`/projects/${project.slug}`}
                      className="inline-block text-sm text-butter transition group-hover:translate-x-1 hover:opacity-80"
                    >
                      Explore →
                    </Link>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </main>
  );
}

function PostMeta({
  tags,
  date,
  readTime,
  className = "",
}: {
  tags: string[];
  date: string | null;
  readTime: string;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-wrap items-center gap-2.5 text-[13px] text-muted ${className}`}
    >
      {tags.map((tag) => (
        <span key={tag} className="rounded-full bg-tag px-3 py-1 text-tag-ink">
          {tag}
        </span>
      ))}
      {date ? <span>{date}</span> : null}
      {date ? <span aria-hidden="true">·</span> : null}
      <span>{readTime}</span>
    </div>
  );
}
