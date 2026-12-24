import { notFound } from "next/navigation";
import {
  calculateReadingTimeFromBlocks,
  getPageBlocks,
  getPostBySlug,
} from "@/lib/blog";
import NewsletterForm from "@/app/components/newsletter";
import PageHero, { HeroText } from "@/app/components/page-hero";
import ContentBlocks from "@/app/components/content-blocks";
import Footer from "@/app/components/footer";
export const revalidate = 60;
type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    return { title: "Post not found" };
  }

  return {
    title: `${post.title} | nyphren`,
    description: post.excerpt,
  };
}

export default async function PostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) notFound();

  const blocks = await getPageBlocks(post.id);
  const readTime = calculateReadingTimeFromBlocks(blocks);

  return (
    <main className="min-h-screen bg-mist font-sans text-dusk">
      <PageHero>
        <HeroText
          eyebrow={[post.publishDate, readTime].filter(Boolean).join(" · ")}
          title={post.title}
          subtitle={post.excerpt}
        />
      </PageHero>

      {/* ARTICLE */}
      <article className="relative bg-[linear-gradient(to_bottom,var(--color-dusk)_120px,var(--color-mist)_120px)] px-6">
        <div className="mx-auto -mt-[120px] max-w-3xl">
          <ContentBlocks blocks={blocks} fallbackAlt={post.title} />

          {post.tags.length > 0 ? (
            <div className="flex flex-wrap justify-center gap-2 pt-8">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-tag px-3.5 py-1.5 text-[13px] text-tag-ink"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </article>

      <NewsletterForm />

      <Footer />
    </main>
  );
}
