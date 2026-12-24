"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Report = { created: string[]; skipped: string[]; warnings: string[] };

export default function ImportPanel() {
  const router = useRouter();
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setRunning(true);
    setError(null);
    setReport(null);
    try {
      const response = await fetch("/api/admin/import-notion", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? `Failed (${response.status})`);
      setReport(data);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setRunning(false);
    }
  }

  return (
    <section className="rounded-[28px] bg-card p-6 shadow-[0_20px_60px_rgb(46_40_64/0.12)]">
      <h2 className="mb-1 font-serif text-2xl">Copy from Notion</h2>
      <p className="mb-4 text-sm text-muted">
        Copies every post, project and published work from Notion, drafts
        included, with their images. Anything already copied is skipped, so
        your edits here are never overwritten.
      </p>
      <button
        type="button"
        onClick={run}
        disabled={running}
        className="w-full rounded-full border border-dusk/20 px-6 py-2.5 text-sm font-medium transition hover:border-dusk/50 disabled:opacity-50"
      >
        {running ? "Copying… (this can take a few minutes)" : "Copy from Notion"}
      </button>

      {error ? (
        <p role="alert" className="mt-4 text-sm text-[#9B3B4A]">
          {error}
        </p>
      ) : null}

      {report ? (
        <div role="status" className="mt-4 space-y-3 text-sm">
          <p>
            Copied {report.created.length}, skipped {report.skipped.length}.
          </p>
          {[
            ["Copied", report.created],
            ["Skipped", report.skipped],
            ["Warnings", report.warnings],
          ].map(([label, items]) =>
            (items as string[]).length ? (
              <details key={label as string}>
                <summary className="cursor-pointer text-violet">
                  {label as string} ({(items as string[]).length})
                </summary>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
                  {(items as string[]).map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </details>
            ) : null,
          )}
        </div>
      ) : null}
    </section>
  );
}
