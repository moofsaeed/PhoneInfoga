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

export function clientIp(req: Request): string {
  return (req.headers.get("x-forwarded-for")?.split(",")[0] ?? req.headers.get("x-real-ip") ?? "local").trim();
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

/** Counts one AI request. Returns a 429 response when the hourly limit is used up. */
export async function rateLimit(req: Request, userId: string | null): Promise<Response | null> {
  const key = userId ? `ai:user:${userId}` : `ai:ip:${clientIp(req)}`;
  const limit = userId ? limitFromEnv("RATE_LIMIT_USER_PER_HOUR", 120) : limitFromEnv("RATE_LIMIT_GUEST_PER_HOUR", 60);

  let retryAfter: number | null = null;
  const admin = createAdminSupabase();
  if (admin) {
    const { data, error } = await admin.rpc("hit_rate_limit", { p_key: key, p_limit: limit, p_window_seconds: HOUR_SECONDS });
    const row = Array.isArray(data) ? (data[0] as { allowed: boolean; retry_after: number } | undefined) : undefined;
    if (error || !row) console.error(`[rate-limit] shared limiter unavailable, using memory: ${error?.message ?? "no row"}`);
    else retryAfter = row.allowed ? 0 : Math.max(1, row.retry_after);
  }
  retryAfter ??= memoryHit(key, limit, HOUR_SECONDS * 1000);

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
