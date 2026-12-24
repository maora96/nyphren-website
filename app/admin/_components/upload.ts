/**
 * Uploads an image to Blob through /api/admin/upload. Big photos are shrunk
 * in the browser first (longest side 2400px, JPEG), which keeps pages fast
 * and stays under Vercel's 4.5 MB request limit.
 */

const MAX_SIDE = 2400;
const KEEP_UNDER_BYTES = 2.5 * 1024 * 1024;

async function shrink(file: File): Promise<File> {
  // GIFs would lose their animation, SVGs are already small.
  if (file.type === "image/gif" || file.type === "image/svg+xml") return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file; // A format the browser can't decode: send it as it is.
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size <= KEEP_UNDER_BYTES) {
    bitmap.close();
    return file;
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) return file;
  // JPEG has no transparency: put transparent PNGs on white, not black.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.86),
  );
  if (!blob) return file;
  const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
  return new File([blob], name, { type: "image/jpeg" });
}

export async function uploadImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("That file isn't an image.");
  }
  const body = new FormData();
  body.append("file", await shrink(file));
  const response = await fetch("/api/admin/upload", { method: "POST", body });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.url) {
    throw new Error(data.error ?? `Upload failed (${response.status})`);
  }
  return data.url as string;
}
