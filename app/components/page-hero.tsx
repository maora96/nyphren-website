import Nav from "./navbar";
import Fireflies from "./fireflies";

/**
 * Watercolour meadow header shared by every page: the sticky menu sits on
 * top of it, the picture fades into the page's dusk colour at the bottom.
 */
export default function PageHero({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Nav />
      <div className="relative overflow-hidden md:-mt-[72px] md:pt-[72px]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[url(/bg-watercolor.jpg)] bg-cover bg-position-[center_40%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_35%,rgb(231_227_166/0.16),transparent_70%),linear-gradient(to_bottom,rgb(46_40_64/0.45)_0%,rgb(46_40_64/0.78)_50%,var(--color-dusk)_90%)]"
        />
        <Fireflies />
        <div className="relative">{children}</div>
      </div>
    </>
  );
}

/** Eyebrow, title and subtitle used at the top of most pages. */
export function HeroText({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="mx-auto max-w-4xl px-6 pb-48 pt-24 text-center md:pt-28">
      {eyebrow ? (
        <p className="mb-5 text-[13px] uppercase tracking-[0.2em] text-butter">
          {eyebrow}
        </p>
      ) : null}
      <h1 className="mb-6 font-serif text-5xl leading-[1.05] tracking-[-0.025em] text-white [text-shadow:0_4px_40px_rgb(0_0_0/0.4)] md:text-7xl lg:text-[84px]">
        {title}
      </h1>
      {subtitle ? (
        <p className="mx-auto max-w-2xl font-serif text-xl italic leading-relaxed text-white/80 md:text-[21px]">
          {subtitle}
        </p>
      ) : null}
      {children}
    </header>
  );
}
