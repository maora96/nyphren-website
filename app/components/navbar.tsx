"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Nav() {
  const pathname = usePathname();

  const isActive = (path: string) => {
    return pathname.startsWith(path);
  };

  const linkClass = (path: string) =>
    isActive(path)
      ? "text-butter"
      : "text-white/80 hover:text-white transition";

  return (
    <nav className="sticky top-0 z-50 border-b border-white/10 bg-dusk/60 font-sans backdrop-blur-md md:h-[72px]">
      <div className="mx-auto flex h-full max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-8 py-4">
        <Link
          href="/"
          className="font-serif text-[26px] text-butter [text-shadow:0_0_18px_rgb(231_227_166/0.45)]"
        >
          nyphren
        </Link>

        <div className="flex flex-wrap gap-x-8 gap-y-1 text-sm">
          <Link href="/blog" className={linkClass("/blog")}>
            blog
          </Link>

          <Link
            href="/published-works"
            className={linkClass("/published-works")}
          >
            published works
          </Link>

          <Link href="/projects" className={linkClass("/projects")}>
            projects
          </Link>

          <Link href="/about" className={linkClass("/about")}>
            about
          </Link>
        </div>
      </div>
    </nav>
  );
}
