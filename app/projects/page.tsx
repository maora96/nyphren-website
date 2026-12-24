import Link from "next/link";
import { getAllPublishedProjects } from "@/lib/projects";
import PageHero, { HeroText } from "../components/page-hero";
import Fireflies from "../components/fireflies";
import TreeLine from "../components/tree-line";
import Footer from "../components/footer";
export const revalidate = 60;
export default async function ProjectsPage() {
  const projects = await getAllPublishedProjects();
  const featured = projects.find((project) => project.featured) ?? projects[0];
  const otherProjects = projects.filter(
    (project) => project.id !== featured?.id,
  );

  return (
    <main className="min-h-screen bg-dusk font-sans text-white">
      <PageHero>
        <HeroText
          eyebrow="Projects"
          title="Things I'm building"
          subtitle="Writing, games, etc"
        />
      </PageHero>

      {/* FEATURED PROJECT */}
      {featured && (
        <section className="bg-[linear-gradient(to_bottom,var(--color-dusk)_120px,var(--color-mist)_120px)] px-6 pb-16">
          <Link
            href={`/projects/${featured.slug}`}
            className="relative mx-auto -mt-[120px] flex max-w-[1040px] flex-wrap items-center gap-12 rounded-[28px] bg-card p-8 text-dusk shadow-[0_30px_80px_rgb(46_40_64/0.3)] transition duration-300 hover:-translate-y-1 md:p-12"
          >
            {featured.coverUrl ? (
              <div className="mx-auto shrink-0 rounded-full bg-dusk p-2.5 shadow-[0_0_0_2px_rgb(231_227_166/0.7),0_0_50px_rgb(231_227_166/0.45)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={featured.coverUrl}
                  alt={featured.title}
                  className="h-60 w-60 rounded-full object-cover object-[center_20%] md:h-[280px] md:w-[280px]"
                />
              </div>
            ) : null}

            <div className="min-w-0 flex-[1_1_380px]">
              <p className="mb-3.5 text-[13px] uppercase tracking-[0.2em] text-violet">
                Featured Project
              </p>
              <h2 className="mb-4 font-serif text-5xl leading-[1.02] md:text-[52px]">
                {featured.title}
              </h2>
              <p className="mb-5 font-serif text-xl italic leading-normal text-body">
                {featured.description}
              </p>
              <Tags tags={featured.tags} />
              {featured.status && (
                <p className="mb-7 mt-4 text-sm text-muted">
                  Status: {featured.status}
                </p>
              )}
              <span className="mt-3 inline-block rounded-full bg-dusk px-7 py-3 text-butter">
                Explore project
              </span>
            </div>
          </Link>
        </section>
      )}

      {/* OTHER PROJECTS */}
      {otherProjects.length > 0 ? (
        <>
          <TreeLine
            fill="var(--color-dusk-light)"
            variant="b"
            className="bg-mist"
          />
          <section className="relative overflow-hidden bg-[linear-gradient(to_bottom,var(--color-dusk-light),var(--color-dusk-mid)_55%,var(--color-dusk))] px-6 pb-32 pt-20">
            <Fireflies
              positions={[
                { top: "14%", left: "8%" },
                { top: "30%", left: "92%", delay: "-2s" },
                { top: "76%", left: "5%", delay: "-4s" },
              ]}
            />
            <div className="relative mx-auto grid max-w-[1040px] gap-6 md:grid-cols-2">
              {otherProjects.map((project) => (
                <Link
                  key={project.id}
                  href={`/projects/${project.slug}`}
                  className="flex flex-col gap-3 rounded-[28px] border border-white/[0.14] bg-white/[0.07] p-9 backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-butter/40"
                >
                  {project.status && (
                    <p className="text-xs uppercase tracking-[0.18em] text-butter">
                      Status: {project.status}
                    </p>
                  )}
                  <h3 className="font-serif text-[34px] leading-tight">
                    {project.title}
                  </h3>
                  <p className="text-[15px] leading-[1.8] text-white/80">
                    {project.description}
                  </p>
                  {project.tags.length > 0 ? (
                    <div className="flex flex-wrap gap-2 text-xs">
                      {project.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-white/[0.12] px-3 py-1"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  <span className="mt-auto pt-3 text-sm text-butter">
                    Explore project →
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </>
      ) : (
        <div className="h-24 bg-mist" />
      )}

      <Footer />
    </main>
  );
}

function Tags({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2 text-[13px]">
      {tags.map((tag) => (
        <span key={tag} className="rounded-full bg-tag px-3 py-1 text-tag-ink">
          {tag}
        </span>
      ))}
    </div>
  );
}
