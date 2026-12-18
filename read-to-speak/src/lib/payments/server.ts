import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminSupabase } from "../supabase/server";
import type { Checkout, PaymentStore } from "./fulfill";
import { createMoyasarClient, type MoyasarClient } from "./moyasar";

/**
 * Payments are on when Supabase (with the service role key) and MOYASAR_SECRET_KEY are set.
 * The secret key and the webhook secret stay on the server; the browser only ever gets the
 * hosted payment page URL.
 */
export function getMoyasar(): MoyasarClient | null {
  const key = process.env.MOYASAR_SECRET_KEY?.trim();
  // MOYASAR_API_URL is only for local tests against a mock; leave it unset in production.
  return key ? createMoyasarClient(key, fetch, process.env.MOYASAR_API_URL?.trim() || undefined) : null;
}

export function paymentsEnabled(): boolean {
  return Boolean(process.env.MOYASAR_SECRET_KEY?.trim() && createAdminSupabase());
}

export function isTestMode(): boolean {
  return process.env.MOYASAR_SECRET_KEY?.trim().startsWith("sk_test_") ?? false;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CHECKOUT_COLUMNS = "id, user_id, product, amount_halalas, currency, status, provider_invoice_id";

function fail(what: string, message: string): never {
  throw new Error(`[payments] ${what}: ${message}`);
}

export function createPaymentStore(admin: SupabaseClient): PaymentStore {
  return {
    async findCheckout(id) {
      if (!UUID.test(id)) return null;
      const { data, error } = await admin.from("checkouts").select(CHECKOUT_COLUMNS).eq("id", id).maybeSingle();
      if (error) fail("read checkout", error.message);
      return (data as Checkout | null) ?? null;
    },
    async findCheckoutByInvoice(invoiceId) {
      const { data, error } = await admin.from("checkouts").select(CHECKOUT_COLUMNS).eq("provider_invoice_id", invoiceId).maybeSingle();
      if (error) fail("read checkout", error.message);
      return (data as Checkout | null) ?? null;
    },
    async insertPurchase(row) {
      const { error } = await admin.from("purchases").insert(row);
      if (!error) return "inserted";
      if (error.code === "23505") return "duplicate"; // unique provider_ref
      fail("insert purchase", error.message);
    },
    async markCheckoutPaid(id, providerRef) {
      const { error } = await admin
        .from("checkouts")
        .update({ status: "paid", provider_ref: providerRef, paid_at: new Date().toISOString() })
        .eq("id", id);
      if (error) fail("update checkout", error.message);
    },
    async getPlan(userId) {
      const { data, error } = await admin.from("profiles").select("plan").eq("id", userId).maybeSingle();
      if (error) fail("read profile", error.message);
      return (data as { plan?: string } | null)?.plan ?? null;
    },
    async setPlan(userId, plan) {
      // upsert: a user created before the profile trigger may have no row yet.
      const { error } = await admin.from("profiles").upsert({ id: userId, plan }, { onConflict: "id" });
      if (error) fail("update plan", error.message);
    },
  };
}

export function getPaymentStore(): PaymentStore | null {
  const admin = createAdminSupabase();
  return admin ? createPaymentStore(admin) : null;
}

/** A checkout of the signed-in learner (null for anyone else's). */
export async function getOwnCheckout(id: string, userId: string): Promise<Checkout | null> {
  const store = getPaymentStore();
  const checkout = store ? await store.findCheckout(id) : null;
  return checkout && checkout.user_id === userId ? checkout : null;
}
