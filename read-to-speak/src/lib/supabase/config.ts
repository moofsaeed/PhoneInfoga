/**
 * Supabase settings. Accounts, synced progress, lesson access and the admin area are on
 * only when both public values are set. Without them the app works as in phase 1:
 * every lesson is open and progress stays in localStorage.
 *
 * NEXT_PUBLIC_* values are written into the browser bundle at build time, so they must be
 * referenced literally here. They are public by design (the anon / publishable key only
 * grants what row-level security allows).
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

export function isSupabaseConfigured(): boolean {
  return SUPABASE_URL.length > 0 && SUPABASE_ANON_KEY.length > 0;
}

/** The Google button needs the provider enabled in Supabase first, so it is opt-in. */
export const GOOGLE_SIGN_IN_ENABLED = process.env.NEXT_PUBLIC_AUTH_GOOGLE === "true";

/**
 * Only same-site paths are allowed after sign-in, never another origin. URL parsing drops tabs
 * and newlines and treats "\\" like "/", so control characters and backslashes are refused
 * outright, and the result must still resolve to the same origin.
 */
export function safeNextPath(next: string | null | undefined, fallback = "/"): string {
  if (!next || !next.startsWith("/") || next.includes("\\") || /[\u0000-\u001f\u007f]/.test(next)) return fallback;
  try {
    const base = "https://same-site.invalid";
    const url = new URL(next, base);
    if (url.origin !== base) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
