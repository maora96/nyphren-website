import {
  getPublishedWorkBlocks,
  getPublishedWorkBySlug,
} from "@/lib/published-works";
import { notFound } from "next/navigation";
import PageHero, { HeroText } from "@/app/components/page-hero";
import ContentBlocks from "@/app/components/content-blocks";
import Footer from "@/app/components/footer";
export const revalidate = 60;
type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const publishedWork = await getPublishedWorkBySlug(slug);

  if (!publishedWork) {
    return { title: "publishedWork not found" };
  }

  return {
    title: `${publishedWork.title} | nyphren`,
    description: publishedWork.description,
  };
}

export default async function PublishedWorkPage({ params }: PageProps) {
  const { slug } = await params;
  const publishedWork = await getPublishedWorkBySlug(slug);

  if (!publishedWork) notFound();

  const blocks = await getPublishedWorkBlocks(publishedWork.id);

  return (
    <main className="min-h-screen bg-mist font-sans text-dusk">
      <PageHero>
        <HeroText
          eyebrow="Published Work"
          title={publishedWork.title}
          subtitle={publishedWork.description}
        >
          {publishedWork.url && (
            <a
              href={publishedWork.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-butter to-lavender px-9 py-4 font-medium text-dusk shadow-[0_0_0_6px_rgb(231_227_166/0.12),0_0_40px_rgb(231_227_166/0.35)] transition hover:scale-105"
            >
              Check it out
              <svg
                aria-hidden="true"
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <path d="M4 10 L10 4 M5 4 H10 V9" />
              </svg>
            </a>
          )}
          {publishedWork.tags.length > 0 ? (
            <div className="mt-7 flex flex-wrap justify-center gap-2 text-[13px]">
              {publishedWork.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-white/15 bg-white/[0.12] px-3.5 py-1 text-white"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
        </HeroText>
      </PageHero>

      {/* VISUAL */}
      {publishedWork.coverUrl ? (
        <div className="relative bg-[linear-gradient(to_bottom,var(--color-dusk)_140px,var(--color-mist)_140px)] px-6">
          <div className="mx-auto -mt-[140px] max-w-[880px] rounded-[28px] bg-dusk p-3 shadow-[0_0_0_1px_rgb(231_227_166/0.5),0_0_60px_rgb(231_227_166/0.25),0_30px_70px_rgb(46_40_64/0.45)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={publishedWork.coverUrl}
              alt={publishedWork.title}
              className="block aspect-video w-full rounded-[18px] object-cover"
            />
          </div>
        </div>
      ) : null}

      {/* CONTENT */}
      <section className="px-6 pb-32 pt-[72px]">
        <div className="mx-auto max-w-3xl">
          <ContentBlocks blocks={blocks} fallbackAlt={publishedWork.title} />
        </div>
      </section>

      <Footer />
    </main>
  );
}
