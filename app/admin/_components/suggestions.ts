import type { Entry } from "@/lib/db";

/** Tags and project statuses already in use, offered while typing. */
export function editorSuggestions(entries: Entry[]) {
  const tags = new Set<string>();
  const statuses = new Set<string>();
  for (const entry of entries) {
    entry.tags.forEach((tag) => tags.add(tag));
    if (entry.status) statuses.add(entry.status);
  }
  return {
    tags: [...tags].sort((a, b) => a.localeCompare(b)),
    statuses: [...statuses].sort((a, b) => a.localeCompare(b)),
  };
}
