import "server-only";
import { z } from "zod";
import { AIError } from "./ai";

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

/* Best-effort in-memory rate limiter (per server instance). Use a shared store such as Redis when running several instances. */
const buckets = new Map<string, { count: number; reset: number }>();

export function rateLimit(req: Request, scope: string, limit: number, windowMs: number): Response | null {
  const ip = (req.headers.get("x-forwarded-for")?.split(",")[0] ?? req.headers.get("x-real-ip") ?? "local").trim();
  const key = `${scope}:${ip}`;
  const now = Date.now();
  if (buckets.size > 10_000) {
    for (const [k, b] of buckets) if (b.reset <= now) buckets.delete(k);
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.reset <= now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return null;
  }
  bucket.count++;
  if (bucket.count > limit) {
    const retry = Math.ceil((bucket.reset - now) / 1000);
    return jsonError(429, "طلبات كثيرة خلال وقت قصير. انتظر قليلًا ثم حاول مرة أخرى.", { "retry-after": String(retry) });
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
