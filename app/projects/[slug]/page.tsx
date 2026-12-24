import { notFound } from "next/navigation";
import { getProjectBlocks, getProjectBySlug } from "@/lib/projects";
import PageHero, { HeroText } from "@/app/components/page-hero";
import ContentBlocks from "@/app/components/content-blocks";
import Footer from "@/app/components/footer";
export const revalidate = 60;
type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);

  if (!project) {
    return { title: "Project not found" };
  }

  return {
    title: `${project.title} | nyphren`,
    description: project.description,
  };
}

export default async function ProjectPage({ params }: PageProps) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);

  if (!project) notFound();

  const blocks = await getProjectBlocks(project.id);

  return (
    <main className="min-h-screen bg-mist font-sans text-dusk">
      <PageHero>
        <HeroText
          eyebrow="Project"
          title={project.title}
          subtitle={project.description}
        >
          {project.tags.length > 0 ? (
            <div className="mt-7 flex flex-wrap justify-center gap-2 text-[13px]">
              {project.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-white/15 bg-white/[0.12] px-3.5 py-1 text-white"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
          {project.status && (
            <p className="mt-4 text-[13px] uppercase tracking-[0.15em] text-butter">
              Status: {project.status}
            </p>
          )}
        </HeroText>
      </PageHero>

      {/* VISUAL */}
      {project.coverUrl ? (
        <div className="relative bg-[linear-gradient(to_bottom,var(--color-dusk)_140px,var(--color-mist)_140px)] px-6">
          <div className="mx-auto -mt-[140px] w-full max-w-[360px] rounded-[28px] bg-dusk p-3 shadow-[0_0_0_1px_rgb(231_227_166/0.5),0_0_60px_rgb(231_227_166/0.3),0_30px_70px_rgb(46_40_64/0.45)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={project.coverUrl}
              alt={project.title}
              className="block w-full rounded-[18px] object-cover"
            />
          </div>
        </div>
      ) : null}

      {/* CONTENT */}
      <section className="px-6 pb-32 pt-[72px]">
        <div className="mx-auto max-w-3xl">
          <ContentBlocks blocks={blocks} fallbackAlt={project.title} />
        </div>
      </section>

      <Footer />
    </main>
  );
}
