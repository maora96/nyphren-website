import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { login } from "../actions";

type PageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function LoginPage({ searchParams }: PageProps) {
  if (await isAdmin()) redirect("/admin");
  const { error } = await searchParams;

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-dusk px-6">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[url(/bg-watercolor.jpg)] bg-cover bg-position-[center_40%] opacity-40"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(46_40_64/0.4),var(--color-dusk))]"
      />

      <form
        action={login}
        className="relative w-full max-w-sm rounded-[28px] bg-card p-8 text-dusk shadow-[0_0_0_1px_rgb(231_227_166/0.4),0_0_60px_rgb(231_227_166/0.2),0_30px_70px_rgb(0_0_0/0.35)]"
      >
        <p className="mb-1 font-serif text-[26px] text-dusk">nyphren</p>
        <p className="mb-6 text-[13px] uppercase tracking-[0.2em] text-violet">
          Editor
        </p>

        <label htmlFor="password" className="mb-2 block text-sm text-body">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoFocus
          autoComplete="current-password"
          className="mb-4 w-full rounded-2xl border border-dusk/15 bg-white px-4 py-3 outline-none focus:border-violet focus:ring-2 focus:ring-lavender/50"
        />

        {error ? (
          <p role="alert" className="mb-4 text-sm text-[#9B3B4A]">
            That password isn&apos;t right.
          </p>
        ) : null}

        <button
          type="submit"
          className="w-full rounded-full bg-dusk px-6 py-3 font-medium text-butter transition hover:bg-dusk-mid"
        >
          Log in
        </button>
      </form>
    </main>
  );
}
