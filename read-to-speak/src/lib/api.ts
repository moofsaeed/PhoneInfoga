import "server-only";
import { z } from "zod";
import { AIError } from "./ai";
import { createAdminSupabase } from "./supabase/server";

export const MAX_BODY_BYTES = 32 * 1024;

export function jsonError(status: number, error: string, headers?: HeadersInit): Response {
  return Response.json({ error }, { status, headers: { "cache-control": "no-store", ...headers } });
}

/** Reads and validates a JSON body with a hard size cap. Returns a Response on failure. */
export async function readJson<T extends z.ZodType>(req: Request, schema: T): Promise<{ data: z.infer<T> } | { response: Response }> {
  const type = req.headers.get("content-type") ?? "";
  if (!type.includes("application/json")) return { response: jsonError(415, "يجب إرسال البيانات بصيغة JSON.") };
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY_BYTES) return { response: jsonError(413, "الطلب أكبر من المسموح.") };

  let text: string;
  try {
    text = await req.text();
  } catch {
    return { response: jsonError(400, "تعذّرت قراءة الطلب.") };
  }
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) return { response: jsonError(413, "الطلب أكبر من المسموح.") };

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { response: jsonError(400, "صيغة JSON غير صحيحة.") };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { response: jsonError(400, "البيانات المرسلة غير صالحة.") };
  return { data: parsed.data };
}

/*
 * Shared rate limit for the AI routes, so limits hold across server instances and cap AI cost.
 * Keyed by user id when signed in, by IP when signed out, counted per hour in Postgres
 * (public.hit_rate_limit). Without Supabase, or if the database call fails, a per-instance
 * in-memory counter is used instead so the app keeps working.
 */
const HOUR_SECONDS = 3600;

function limitFromEnv(name: string, fallback: number): number {
  const n = Number(process.env[name]);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

/**
 * The client IP as the nearest proxy saw it. Headers set by the platform come first (Vercel
 * replaces x-forwarded-for and x-real-ip; Nginx usually sets x-real-ip to $remote_addr). In
 * x-forwarded-for only the right-most hop was added by our proxy: the left ones come from the
 * client and can be forged, so they are never used.
 */
export function clientIp(req: Request): string {
  const platform = req.headers.get("x-vercel-forwarded-for") ?? req.headers.get("x-real-ip");
  if (platform?.trim()) return platform.split(",")[0].trim();
  const hops = req.headers.get("x-forwarded-for")?.split(",").map((h) => h.trim()).filter(Boolean) ?? [];
  return hops.at(-1) ?? "local";
}

const buckets = new Map<string, { count: number; reset: number }>();

function memoryHit(key: string, limit: number, windowMs: number): number {
  const now = Date.now();
  if (buckets.size > 10_000) {
    for (const [k, b] of buckets) if (b.reset <= now) buckets.delete(k);
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.reset <= now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return 0;
  }
  bucket.count++;
  return bucket.count > limit ? Math.ceil((bucket.reset - now) / 1000) : 0;
}

/** Arabic minutes after «بعد»: دقيقة، دقيقتين، ٣–١٠ دقائق، ١١+ دقيقة. */
function minutesLabel(n: number): string {
  if (n <= 1) return "دقيقة";
  if (n === 2) return "دقيقتين";
  if (n <= 10) return `${n} دقائق`;
  return `${n} دقيقة`;
}

/** One counter hit; returns seconds to wait (0 when allowed). */
async function hit(key: string, limit: number): Promise<number> {
  const admin = createAdminSupabase();
  if (admin) {
    const { data, error } = await admin.rpc("hit_rate_limit", { p_key: key, p_limit: limit, p_window_seconds: HOUR_SECONDS });
    const row = Array.isArray(data) ? (data[0] as { allowed: boolean; retry_after: number } | undefined) : undefined;
    if (!error && row) return row.allowed ? 0 : Math.max(1, row.retry_after);
    console.error(`[rate-limit] shared limiter unavailable, using memory: ${error?.message ?? "no row"}`);
  }
  return memoryHit(key, limit, HOUR_SECONDS * 1000);
}

/**
 * Counts one AI request. Returns a 429 response when the hourly limit is used up.
 * Signed-out requests also count against one shared guest budget, a backstop in case
 * the IP is shared or wrong, so AI spend from anonymous traffic always has a ceiling.
 */
export async function rateLimit(req: Request, userId: string | null): Promise<Response | null> {
  let retryAfter: number;
  if (userId) {
    retryAfter = await hit(`ai:user:${userId}`, limitFromEnv("RATE_LIMIT_USER_PER_HOUR", 120));
  } else {
    retryAfter = await hit(`ai:ip:${clientIp(req)}`, limitFromEnv("RATE_LIMIT_GUEST_PER_HOUR", 60));
    if (retryAfter === 0) retryAfter = await hit("ai:guests", limitFromEnv("RATE_LIMIT_GUESTS_TOTAL_PER_HOUR", 1000));
  }

  if (retryAfter > 0) {
    return jsonError(429, `وصلت إلى حدّ التمارين في هذه الساعة. حاول مرة أخرى بعد ${minutesLabel(Math.ceil(retryAfter / 60))} تقريبًا.`, {
      "retry-after": String(retryAfter),
    });
  }
  return null;
}

/** Arabic, learner-facing message for an AI failure. Internal details stay in server logs. */
export function aiErrorResponse(e: unknown): Response {
  const err = e instanceof AIError ? e : new AIError("Unexpected error", "upstream");
  console.error(`[ai] ${err.kind}: ${err.message}`);
  switch (err.kind) {
    case "not_configured":
      return jsonError(503, "مساعد الذكاء الاصطناعي غير مُعدّ على الخادم بعد. راجع ملف README لإعداده.");
    case "rate_limited":
      return jsonError(429, "الخدمة مشغولة الآن. حاول بعد دقيقة.");
    case "refused":
      return jsonError(422, "لم يستطع المساعد الرد على هذا. جرّب صياغة أخرى مرتبطة بالدرس.");
    case "invalid_output":
      return jsonError(502, "وصل رد غير مكتمل من المساعد. حاول مرة أخرى.");
    default:
      return jsonError(502, "تعذّر الوصول إلى المساعد الآن. حاول مرة أخرى بعد قليل.");
  }
}

/** Starting a payment: a few per hour per learner is plenty, and it bounds calls to Moyasar. */
export async function checkoutRateLimit(userId: string): Promise<Response | null> {
  const retryAfter = await hit(`checkout:user:${userId}`, limitFromEnv("RATE_LIMIT_CHECKOUT_PER_HOUR", 10));
  if (retryAfter === 0) return null;
  return jsonError(429, `محاولات دفع كثيرة. حاول مرة أخرى بعد ${minutesLabel(Math.ceil(retryAfter / 60))} تقريبًا.`, {
    "retry-after": String(retryAfter),
  });
}
