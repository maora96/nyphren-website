import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth";

// Copying every page and image can take a while.
export const maxDuration = 300;

export async function POST() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  }

  try {
    // Loaded here so the site still builds once the Notion keys are removed.
    const { importFromNotion } = await import("@/lib/notion-import");
    const report = await importFromNotion();
    revalidatePath("/", "layout");
    return NextResponse.json(report);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}
