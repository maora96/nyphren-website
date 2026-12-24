import { getAllPublishedWorks } from "@/lib/published-works";
import Link from "next/link";
import PageHero, { HeroText } from "../components/page-hero";
import Footer from "../components/footer";
export const revalidate = 60;

export default async function PublishedWorksPage() {
  const publishedWorks = await getAllPublishedWorks();
  const featured =
    publishedWorks.find((work) => work.featured) ?? publishedWorks[0];
  const otherPublishedWorks = publishedWorks.filter(
    (work) => work.id !== featured?.id,
  );

  return (
    <main className="min-h-screen bg-mist font-sans text-dusk">
      <PageHero>
        <HeroText
          eyebrow="Published Works"
          title="Things I published"
          subtitle="Writing, games, etc"
        />
      </PageHero>

      {/* FEATURED PUBLISHED WORK */}
      {featured && (
        <section className="bg-[linear-gradient(to_bottom,var(--color-dusk)_120px,var(--color-mist)_120px)] px-6 pb-24">
          <Link
            href={`/published-works/${featured.slug}`}
            className="relative mx-auto -mt-[120px] grid max-w-[1040px] overflow-hidden rounded-[28px] bg-card shadow-[0_30px_80px_rgb(46_40_64/0.3)] transition duration-300 hover:-translate-y-1 md:grid-cols-2"
          >
            <Cover
              url={featured.coverUrl}
              alt={featured.title}
              className="min-h-[260px] md:min-h-[380px]"
            />

            <div className="relative flex flex-col justify-center p-8 md:px-13 md:py-14">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[url(/bg-paper-texture.avif)] bg-cover opacity-5 mix-blend-multiply"
              />
              <p className="relative mb-3.5 text-[13px] uppercase tracking-[0.2em] text-violet">
                Featured Published Work
              </p>
              <h2 className="relative mb-4 font-serif text-4xl leading-[1.05] md:text-5xl">
                {featured.title}
              </h2>
              <p className="relative mb-5 font-serif text-xl italic leading-normal text-body">
                {featured.description}
              </p>
              <Tags tags={featured.tags} className="relative mb-7" />
              <span className="relative self-start rounded-full bg-dusk px-7 py-3 text-butter">
                Explore work
              </span>
            </div>
          </Link>
        </section>
      )}

      {/* OTHER WORKS */}
      {otherPublishedWorks.length > 0 ? (
        <section className="px-6 pb-32">
          <div className="mx-auto grid max-w-[1040px] gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {otherPublishedWorks.map((work) => (
              <Link
                key={work.id}
                href={`/published-works/${work.slug}`}
                className="group flex flex-col overflow-hidden rounded-3xl border border-dusk/5 bg-card shadow-[0_14px_36px_rgb(46_40_64/0.08)] transition duration-300 hover:-translate-y-1"
              >
                <Cover
                  url={work.coverUrl}
                  alt={work.title}
                  className="aspect-[3/2]"
                />
                <div className="flex flex-1 flex-col gap-2.5 p-7">
                  <h3 className="font-serif text-[28px] leading-tight">
                    {work.title}
                  </h3>
                  <p className="text-[15px] leading-[1.7] text-body">
                    {work.description}
                  </p>
                  <Tags tags={work.tags} className="text-xs" />
                  <span className="mt-auto pt-2.5 text-sm text-violet transition group-hover:translate-x-1">
                    Explore work →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <Footer />
    </main>
  );
}

function Cover({
  url,
  alt,
  className = "",
}: {
  url: string | null;
  alt: string;
  className?: string;
}) {
  return (
    <div
      className={`relative overflow-hidden bg-[linear-gradient(135deg,var(--color-lavender),var(--color-dusk-light))] ${className}`}
    >
      {url ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={url}
          alt={alt}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[url(/bg-watercolor.jpg)] bg-cover bg-center opacity-40 mix-blend-soft-light"
        />
      )}
    </div>
  );
}

function Tags({ tags, className = "" }: { tags: string[]; className?: string }) {
  if (tags.length === 0) return null;
  return (
    <div className={`flex flex-wrap gap-2 text-[13px] ${className}`}>
      {tags.map((tag) => (
        <span key={tag} className="rounded-full bg-tag px-3 py-1 text-tag-ink">
          {tag}
        </span>
      ))}
    </div>
  );
}
