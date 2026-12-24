import Image from "next/image";
import Link from "next/link";
import PageHero, { HeroText } from "../components/page-hero";
import Footer from "../components/footer";

export default function AboutPage() {
  const links = [
    {
      name: "Instagram",
      href: "https://instagram.com/nyphren",
      description: "art, sketches, posted once in a blue moon",
    },
    {
      name: "Bluesky",
      href: "https://bsky.app/profile/nyphren.bsky.social",
      description: "mostly personal thoughts and some art/writing sharing",
    },
    {
      name: "Writing blog",
      href: "https://writingmoth.tumblr.com",
      description: "for my short stories and novel projects",
    },
    {
      name: "Dev blog",
      href: "https://wilderlingdev.tumblr.com",
      description: "for my games",
    },
    {
      name: "Personal blog",
      href: "https://nyphren.tumblr.com",
      description: "mostly fandom stuff and some dnd",
    },
  ];

  return (
    <main className="min-h-screen bg-mist font-sans text-dusk">
      <PageHero>
        <HeroText
          eyebrow="About"
          title="nemo aka nyphren aka ren"
          subtitle="I’m a writer drawn to complex platonic relationships, weird magic and worlds, and forest creatures. I like creating things that sit somewhere between art, code, and writing."
        />
      </PageHero>

      <div className="relative bg-[linear-gradient(to_bottom,var(--color-dusk)_140px,var(--color-mist)_140px)] px-6">
        <div className="mx-auto -mt-[140px] h-[300px] w-[300px] rounded-full bg-mist p-2.5 shadow-[0_0_0_2px_rgb(231_227_166/0.7),0_0_60px_rgb(231_227_166/0.35),0_30px_70px_rgb(46_40_64/0.35)]">
          <Image
            src="/icon-ren.jpg"
            alt="Pencil sketch of a sleeping figure wrapped in leafy branches"
            width={280}
            height={280}
            className="h-full w-full rounded-full object-cover"
          />
        </div>
      </div>

      {/* LINKS HUB */}
      <section className="px-6 pb-[72px] pt-20">
        <div className="mx-auto grid max-w-[1040px] gap-5 md:grid-cols-2">
          {links.map((link) => (
            <a
              key={link.name}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-start gap-5 rounded-3xl border border-dusk/5 bg-card px-8 py-7 shadow-[0_12px_32px_rgb(46_40_64/0.07)] transition duration-300 hover:-translate-y-1"
            >
              <div className="min-w-0 flex-1">
                <h2 className="mb-1.5 font-serif text-[28px] leading-tight">
                  {link.name}
                </h2>
                <p className="text-[15px] leading-relaxed text-body">
                  {link.description}
                </p>
              </div>
              <span className="shrink-0 pt-2 text-sm text-violet transition group-hover:translate-x-1">
                open →
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* QUIET LINE */}
      <section className="px-6 pb-32 text-center">
        <svg
          aria-hidden="true"
          width="120"
          height="24"
          viewBox="0 0 120 24"
          fill="none"
          className="mx-auto mb-7 block"
        >
          <circle cx="20" cy="12" r="3" fill="#B9A8E0" />
          <circle cx="60" cy="12" r="4" fill="#E7E3A6" stroke="#66548F" />
          <circle cx="100" cy="12" r="3" fill="#B9A8E0" />
        </svg>
        <p className="mx-auto max-w-xl font-serif text-[22px] italic leading-relaxed text-body">
          you can also just read the{" "}
          <Link
            href="/blog"
            className="text-violet underline decoration-violet/40 underline-offset-4 hover:decoration-violet"
          >
            blog
          </Link>{" "}
          or explore the{" "}
          <Link
            href="/projects"
            className="text-violet underline decoration-violet/40 underline-offset-4 hover:decoration-violet"
          >
            projects
          </Link>
          .
        </p>
      </section>

      <Footer />
    </main>
  );
}
