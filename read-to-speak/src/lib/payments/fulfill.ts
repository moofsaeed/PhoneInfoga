import { createHash, timingSafeEqual } from "node:crypto";
import { isPaidStatus, type MoyasarClient, type MoyasarPayment } from "./moyasar";
import { parseProduct, planAfter, type ProductId } from "./products";

/*
 * Turning a paid Moyasar payment into lesson access. Kept free of `server-only` and of the
 * Supabase client so the tests can run it with an in-memory store (see fulfill.test.ts);
 * src/lib/payments/server.ts wires the real store.
 */

export type Checkout = {
  id: string;
  user_id: string;
  product: string;
  amount_halalas: number;
  currency: string;
  status: "initiated" | "paid" | "failed";
  provider_invoice_id: string | null;
};

export type PurchaseRow = { user_id: string; product: ProductId; amount_halalas: number; provider: "moyasar"; provider_ref: string };

/** Database access for payments. Every write uses the service role key. */
export interface PaymentStore {
  findCheckout(id: string): Promise<Checkout | null>;
  findCheckoutByInvoice(invoiceId: string): Promise<Checkout | null>;
  /** "duplicate" when a purchase with this provider_ref already exists (it is unique). */
  insertPurchase(row: PurchaseRow): Promise<"inserted" | "duplicate">;
  markCheckoutPaid(id: string, providerRef: string): Promise<void>;
  getPlan(userId: string): Promise<string | null>;
  setPlan(userId: string, plan: "level" | "series"): Promise<void>;
}

export type FulfillResult =
  | { ok: true; status: "fulfilled" | "already"; checkout: Checkout }
  | { ok: false; reason: "not_paid" | "no_checkout" | "mismatch" };

/**
 * Records a payment that was fetched from Moyasar with the secret key (never one taken from a
 * request body). It must be paid, belong to one of our checkouts, and match its amount and
 * currency. Writes a purchases row (provider_ref = payment id) and raises profiles.plan.
 * Running it twice for the same payment changes nothing the second time.
 */
export async function fulfillPayment(store: PaymentStore, payment: MoyasarPayment): Promise<FulfillResult> {
  if (!isPaidStatus(payment.status)) return { ok: false, reason: "not_paid" };

  let checkout: Checkout | null = null;
  if (payment.invoice_id) checkout = await store.findCheckoutByInvoice(payment.invoice_id);
  const metaId = payment.metadata?.checkout_id;
  if (!checkout && typeof metaId === "string") checkout = await store.findCheckout(metaId);
  if (!checkout) return { ok: false, reason: "no_checkout" };

  const product = parseProduct(checkout.product);
  if (!product || payment.amount !== checkout.amount_halalas || payment.currency?.toUpperCase() !== checkout.currency.toUpperCase()) {
    return { ok: false, reason: "mismatch" };
  }

  const inserted = await store.insertPurchase({
    user_id: checkout.user_id,
    product,
    amount_halalas: payment.amount,
    provider: "moyasar",
    provider_ref: payment.id,
  });
  // A repeated webhook (or the success page after the webhook) finds everything done.
  if (inserted === "duplicate" && checkout.status === "paid") return { ok: true, status: "already", checkout };

  await store.setPlan(checkout.user_id, planAfter(await store.getPlan(checkout.user_id), product));
  if (checkout.status !== "paid") await store.markCheckoutPaid(checkout.id, payment.id);
  return { ok: true, status: inserted === "inserted" ? "fulfilled" : "already", checkout };
}

/**
 * For the success page, when the webhook has not arrived (or is not set up): asks Moyasar for the
 * checkout's invoice and records its paid payment.
 */
export async function confirmCheckout(store: PaymentStore, moyasar: MoyasarClient, checkout: Checkout): Promise<boolean> {
  if (checkout.status === "paid") return true;
  if (!checkout.provider_invoice_id) return false;
  const invoice = await moyasar.fetchInvoice(checkout.provider_invoice_id);
  for (const p of invoice.payments ?? []) {
    if (!isPaidStatus(p.status)) continue;
    const result = await fulfillPayment(store, { ...p, invoice_id: p.invoice_id ?? invoice.id });
    if (result.ok) return true;
  }
  return false;
}

export const MAX_WEBHOOK_BYTES = 64 * 1024;

export type WebhookDeps = {
  /** MOYASAR_WEBHOOK_SECRET: the secret token set on the webhook in the Moyasar dashboard. */
  secret: string | undefined;
  moyasar: MoyasarClient | null;
  store: PaymentStore | null;
  log?: (message: string) => void;
};

/** Constant-time comparison of two secrets of any length. */
export function sameSecret(given: unknown, expected: string): boolean {
  if (typeof given !== "string" || given.length === 0 || expected.length === 0) return false;
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

const PAID_EVENTS = new Set(["payment_paid", "payment_captured"]);

function reply(status: number, body: Record<string, unknown>): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

/**
 * POST /api/payments/webhook. Moyasar sends the event with the webhook's secret token in the body
 * (`secret_token`), which is checked in constant time. The body is then used only for the
 * payment id: the payment itself is fetched from Moyasar before anything is recorded.
 * 2xx tells Moyasar to stop; 5xx makes it try again later.
 */
export async function handleMoyasarWebhook(req: Request, deps: WebhookDeps): Promise<Response> {
  const log = deps.log ?? ((m: string) => console.error(m));
  if (!deps.secret || !deps.moyasar || !deps.store) return reply(503, { error: "payments are not configured" });

  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > MAX_WEBHOOK_BYTES) return reply(413, { error: "too large" });
  const text = await req.text();
  if (text.length > MAX_WEBHOOK_BYTES) return reply(413, { error: "too large" });

  let event: { type?: unknown; secret_token?: unknown; data?: { id?: unknown } };
  try {
    event = JSON.parse(text);
  } catch {
    return reply(400, { error: "invalid JSON" });
  }
  if (!event || typeof event !== "object") return reply(400, { error: "invalid event" });
  if (!sameSecret(event.secret_token, deps.secret)) return reply(401, { error: "invalid secret token" });

  const type = typeof event.type === "string" ? event.type : "";
  if (!PAID_EVENTS.has(type)) return reply(200, { ignored: type || "unknown" });
  const paymentId = event.data?.id;
  if (typeof paymentId !== "string" || !paymentId) return reply(400, { error: "missing payment id" });

  let payment: MoyasarPayment;
  try {
    payment = await deps.moyasar.fetchPayment(paymentId);
  } catch (e) {
    log(`[payments] webhook: could not fetch payment ${paymentId}: ${e instanceof Error ? e.message : String(e)}`);
    return reply(502, { error: "could not verify the payment" });
  }

  let result: FulfillResult;
  try {
    result = await fulfillPayment(deps.store, payment);
  } catch (e) {
    log(`[payments] webhook: could not record payment ${paymentId}: ${e instanceof Error ? e.message : String(e)}`);
    return reply(500, { error: "could not record the payment" });
  }
  if (!result.ok) {
    log(`[payments] webhook: payment ${paymentId} not recorded (${result.reason})`);
    return reply(200, { ignored: result.reason });
  }
  return reply(200, { ok: true, status: result.status });
}
