import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { getPageBlocks, getPostBySlug } from "@/lib/blog";
import PageHero, { HeroText } from "@/app/components/page-hero";
import ContentBlocks from "@/app/components/content-blocks";
import Footer from "@/app/components/footer";

export const revalidate = 60;

type PageProps = {
  params: Promise<{ slug: string }>;
};

export default async function NewsletterArchivePostPage({ params }: PageProps) {
  const cookieStore = await cookies();
  const accessCookie = cookieStore.get("newsletter_access")?.value;

  if (
    !process.env.NEWSLETTER_ARCHIVE_KEY ||
    accessCookie !== process.env.NEWSLETTER_ARCHIVE_KEY
  ) {
    redirect("/subscribe");
  }

  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post || post.showOnBlog) {
    notFound();
  }

  const blocks = await getPageBlocks(post.id);

  return (
    <main className="min-h-screen bg-mist font-sans text-dusk">
      <PageHero>
        <HeroText eyebrow="Newsletter exclusive" title={post.title}>
          {post.publishDate ? (
            <p className="text-sm text-white/65">{post.publishDate}</p>
          ) : null}
          <Link
            href="/archive"
            className="mt-6 inline-block text-sm text-butter transition hover:opacity-80"
          >
            ← back to archive
          </Link>
        </HeroText>
      </PageHero>

      <article className="relative bg-[linear-gradient(to_bottom,var(--color-dusk)_120px,var(--color-mist)_120px)] px-6 pb-32">
        <div className="mx-auto -mt-[120px] max-w-3xl">
          {post.coverUrl ? (
            <div className="mb-10 rounded-[28px] bg-dusk p-3 shadow-[0_0_0_1px_rgb(231_227_166/0.5),0_0_60px_rgb(231_227_166/0.25),0_30px_70px_rgb(46_40_64/0.45)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.coverUrl}
                alt={post.title}
                className="block w-full rounded-[18px] object-cover"
              />
            </div>
          ) : null}
          <ContentBlocks blocks={blocks} fallbackAlt={post.title} />
        </div>
      </article>

      <Footer />
    </main>
  );
}
