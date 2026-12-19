import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { safeNextPath } from "@/lib/supabase/config";
import { createUserSupabase } from "@/lib/supabase/server";

/**
 * The magic link and Google both return here. A `code` (PKCE) or a `token_hash` is
 * exchanged for a session cookie, then the learner goes back to where they started.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = safeNextPath(url.searchParams.get("next"), "/dashboard");
  const failed = new URL(`/signin?error=1&next=${encodeURIComponent(next)}`, url.origin);

  const supabase = await createUserSupabase();
  if (!supabase) return NextResponse.redirect(new URL("/", url.origin));

  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  let ok = false;
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
    if (error) console.error(`[auth] code exchange failed: ${error.message}`);
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    ok = !error;
    if (error) console.error(`[auth] OTP verification failed: ${error.message}`);
  }

  const response = NextResponse.redirect(ok ? new URL(next, url.origin) : failed);
  response.headers.set("cache-control", "no-store");
  return response;
}
