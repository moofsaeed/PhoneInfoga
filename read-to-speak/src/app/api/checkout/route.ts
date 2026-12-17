import { z } from "zod";
import { getAccess } from "@/lib/access";
import { checkoutRateLimit, jsonError, readJson } from "@/lib/api";
import { getMoyasar, paymentsEnabled } from "@/lib/payments/server";
import { PRODUCT_IDS, parseProduct, priceHalalas, productLabel, productLevel } from "@/lib/payments/products";
import { createAdminSupabase, getCurrentUser } from "@/lib/supabase/server";

const RequestSchema = z.object({ product: z.enum(PRODUCT_IDS as [string, ...string[]]) });

/**
 * Starts a payment for the signed-in learner: records a checkout, creates a Moyasar invoice for
 * the price set on the server, and returns the hosted payment page URL. The amount never comes
 * from the browser. Paid status reaches us two ways, both checked with Moyasar: the dashboard
 * webhook (/api/payments/webhook) and the success page.
 */
export async function POST(req: Request): Promise<Response> {
  if (!paymentsEnabled()) return jsonError(503, "الدفع الإلكتروني غير مفعّل بعد.");
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "سجّل الدخول أولًا ليُضاف الشراء إلى حسابك.");

  const limited = await checkoutRateLimit(user.id);
  if (limited) return limited;
  const body = await readJson(req, RequestSchema);
  if ("response" in body) return body.response;
  const product = parseProduct(body.data.product)!;

  const access = await getAccess();
  const level = productLevel(product);
  if (access.allLevels || (level && access.levels.has(level))) return jsonError(409, "هذا متاح في حسابك بالفعل.");

  const admin = createAdminSupabase()!;
  const moyasar = getMoyasar()!;
  const amount = priceHalalas(product);
  const { data: row, error } = await admin
    .from("checkouts")
    .insert({ user_id: user.id, product, amount_halalas: amount, currency: "SAR", provider: "moyasar" })
    .select("id")
    .single();
  if (error || !row) {
    console.error(`[payments] could not create checkout: ${error?.message ?? "no row"}`);
    return jsonError(500, "تعذّر بدء الدفع الآن. حاول مرة أخرى بعد قليل.");
  }
  const checkoutId = (row as { id: string }).id;

  const origin = (process.env.SITE_URL?.trim() || new URL(req.url).origin).replace(/\/+$/, "");
  try {
    const invoice = await moyasar.createInvoice({
      amount,
      currency: "SAR",
      description: `اقرأ لتتكلم: ${productLabel(product)}`,
      success_url: `${origin}/pricing/success?checkout=${checkoutId}`,
      back_url: `${origin}/pricing/failed?checkout=${checkoutId}`,
      metadata: { checkout_id: checkoutId, user_id: user.id, product },
    });
    const url = paymentPageUrl(invoice.url);
    if (!invoice.id || !url) throw new Error("invoice without id or https url");
    const { error: updateError } = await admin.from("checkouts").update({ provider_invoice_id: invoice.id }).eq("id", checkoutId);
    if (updateError) throw new Error(`could not save the invoice id: ${updateError.message}`);
    return Response.json({ url }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    console.error(`[payments] could not create invoice: ${e instanceof Error ? e.message : String(e)}`);
    await admin.from("checkouts").update({ status: "failed" }).eq("id", checkoutId);
    return jsonError(502, "تعذّر الوصول إلى بوابة الدفع الآن. حاول مرة أخرى بعد قليل.");
  }
}

/** The hosted payment page must be https (http only for a local mock set with MOYASAR_API_URL). */
function paymentPageUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  try {
    const url = new URL(raw);
    if (url.protocol === "https:") return url.href;
    const local = url.hostname === "127.0.0.1" || url.hostname === "localhost";
    return url.protocol === "http:" && local && process.env.MOYASAR_API_URL ? url.href : null;
  } catch {
    return null;
  }
}
