import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { logout } from "../actions";

export const dynamic = "force-dynamic";

export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();

  return (
    <>
      <header className="sticky top-0 z-30 bg-dusk text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-6">
          <Link href="/admin" className="font-serif text-[22px] text-butter">
            nyphren
          </Link>
          <Link href="/admin" className="text-sm text-white/80 hover:text-white">
            All content
          </Link>
          <div className="ml-auto flex items-center gap-5 text-sm">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="text-white/80 hover:text-white"
            >
              View site ↗
            </a>
            <form action={logout}>
              <button type="submit" className="text-white/60 hover:text-white">
                Log out
              </button>
            </form>
          </div>
        </div>
      </header>
      {children}
    </>
  );
}
