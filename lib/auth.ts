import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const ADMIN_COOKIE = "nyphren_admin";
export const ADMIN_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function password(): string {
  const value = process.env.ADMIN_PASSWORD;
  if (!value) throw new Error("Missing ADMIN_PASSWORD");
  return value;
}

/**
 * The cookie holds a token derived from the password, never the password
 * itself. Changing ADMIN_PASSWORD logs every browser out.
 */
export function sessionToken(): string {
  return createHmac("sha256", password())
    .update("nyphren-admin-session")
    .digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function checkPassword(attempt: string): boolean {
  // Compare hashes so the comparison takes the same time for any length.
  const hash = (value: string) =>
    createHmac("sha256", "nyphren-login").update(value).digest("hex");
  return safeEqual(hash(attempt), hash(password()));
}

export function isValidSession(token: string | undefined): boolean {
  if (!token || !process.env.ADMIN_PASSWORD) return false;
  return safeEqual(token, sessionToken());
}

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  return isValidSession(store.get(ADMIN_COOKIE)?.value);
}

/** Sends anyone who isn't logged in to the login page. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}
