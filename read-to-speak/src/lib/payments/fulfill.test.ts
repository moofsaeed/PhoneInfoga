import assert from "node:assert/strict";
import { test } from "node:test";
import { confirmCheckout, handleMoyasarWebhook, sameSecret, type Checkout, type PaymentStore, type PurchaseRow } from "./fulfill";
import type { MoyasarClient, MoyasarInvoice, MoyasarPayment } from "./moyasar";

const SECRET = "whsec-test-token";
const USER = "11111111-1111-4111-8111-111111111111";

/** In-memory stand-in for the Supabase tables, with purchases.provider_ref unique like the real one. */
function memoryStore(checkouts: Checkout[], plan = "free") {
  const purchases: PurchaseRow[] = [];
  const plans = new Map([[USER, plan]]);
  let writes = 0;
  const store: PaymentStore = {
    findCheckout: async (id) => checkouts.find((c) => c.id === id) ?? null,
    findCheckoutByInvoice: async (inv) => checkouts.find((c) => c.provider_invoice_id === inv) ?? null,
    insertPurchase: async (row) => {
      if (purchases.some((p) => p.provider_ref === row.provider_ref)) return "duplicate";
      purchases.push(row);
      writes++;
      return "inserted";
    },
    markCheckoutPaid: async (id) => {
      const c = checkouts.find((x) => x.id === id)!;
      c.status = "paid";
      writes++;
    },
    getPlan: async (u) => plans.get(u) ?? null,
    setPlan: async (u, p) => {
      plans.set(u, p);
      writes++;
    },
  };
  return { store, purchases, plans, writes: () => writes };
}

function checkout(p: Partial<Checkout> = {}): Checkout {
  return { id: "c1", user_id: USER, product: "level-B1", amount_halalas: 14900, currency: "SAR", status: "initiated", provider_invoice_id: "inv_1", ...p };
}

function moyasar(payments: Record<string, MoyasarPayment>, invoices: Record<string, MoyasarInvoice> = {}): MoyasarClient & { fetched: string[] } {
  const fetched: string[] = [];
  return {
    fetched,
    createInvoice: async () => {
      throw new Error("not used");
    },
    fetchInvoice: async (id) => invoices[id] ?? Promise.reject(new Error("404")),
    fetchPayment: async (id) => {
      fetched.push(id);
      const p = payments[id];
      if (!p) throw new Error("404");
      return p;
    },
  };
}

const paid = (p: Partial<MoyasarPayment> = {}): MoyasarPayment => ({ id: "pay_1", status: "paid", amount: 14900, currency: "SAR", invoice_id: "inv_1", ...p });

function event(body: Record<string, unknown>): Request {
  return new Request("https://example.test/api/payments/webhook", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

const paidEvent = (extra: Record<string, unknown> = {}) => event({ id: "evt_1", type: "payment_paid", secret_token: SECRET, data: { id: "pay_1" }, ...extra });

test("a paid payment records the purchase and unlocks the level", async () => {
  const db = memoryStore([checkout()]);
  const res = await handleMoyasarWebhook(paidEvent(), { secret: SECRET, moyasar: moyasar({ pay_1: paid() }), store: db.store });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, status: "fulfilled" });
  assert.deepEqual(db.purchases, [{ user_id: USER, product: "level-B1", amount_halalas: 14900, provider: "moyasar", provider_ref: "pay_1" }]);
  assert.equal(db.plans.get(USER), "level");
});

test("the same webhook twice is a no-op the second time", async () => {
  const db = memoryStore([checkout()]);
  const deps = { secret: SECRET, moyasar: moyasar({ pay_1: paid() }), store: db.store };
  await handleMoyasarWebhook(paidEvent(), deps);
  const writes = db.writes();
  const res = await handleMoyasarWebhook(paidEvent(), deps);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, status: "already" });
  assert.equal(db.purchases.length, 1);
  assert.equal(db.writes(), writes);
});

test("buying the series sets the series plan; a level never lowers it", async () => {
  const db = memoryStore([checkout({ product: "series", amount_halalas: 59900 })]);
  await handleMoyasarWebhook(paidEvent(), { secret: SECRET, moyasar: moyasar({ pay_1: paid({ amount: 59900 }) }), store: db.store });
  assert.equal(db.plans.get(USER), "series");

  const db2 = memoryStore([checkout()], "series");
  await handleMoyasarWebhook(paidEvent(), { secret: SECRET, moyasar: moyasar({ pay_1: paid() }), store: db2.store });
  assert.equal(db2.plans.get(USER), "series");
});

test("a wrong or missing secret token is refused before Moyasar is asked", async () => {
  for (const token of ["nope", "", undefined, 42]) {
    const db = memoryStore([checkout()]);
    const m = moyasar({ pay_1: paid() });
    const res = await handleMoyasarWebhook(paidEvent({ secret_token: token }), { secret: SECRET, moyasar: m, store: db.store });
    assert.equal(res.status, 401);
    assert.equal(m.fetched.length, 0);
    assert.equal(db.purchases.length, 0);
  }
});

test("the body is not trusted: status and amount come from Moyasar", async () => {
  // The event claims paid, but Moyasar says the payment failed.
  const db = memoryStore([checkout()]);
  let res = await handleMoyasarWebhook(paidEvent({ data: { id: "pay_1", status: "paid", amount: 14900 } }), {
    secret: SECRET,
    moyasar: moyasar({ pay_1: paid({ status: "failed" }) }),
    store: db.store,
  });
  assert.deepEqual(await res.json(), { ignored: "not_paid" });
  assert.equal(db.purchases.length, 0);

  // Paid, but less than the checkout's price.
  res = await handleMoyasarWebhook(paidEvent(), { secret: SECRET, moyasar: moyasar({ pay_1: paid({ amount: 100 }) }), store: db.store, log: () => {} });
  assert.deepEqual(await res.json(), { ignored: "mismatch" });
  // Paid in another currency.
  res = await handleMoyasarWebhook(paidEvent(), { secret: SECRET, moyasar: moyasar({ pay_1: paid({ currency: "USD" }) }), store: db.store, log: () => {} });
  assert.deepEqual(await res.json(), { ignored: "mismatch" });
  // A payment for an invoice that is not ours.
  res = await handleMoyasarWebhook(paidEvent(), { secret: SECRET, moyasar: moyasar({ pay_1: paid({ invoice_id: "inv_other" }) }), store: db.store, log: () => {} });
  assert.deepEqual(await res.json(), { ignored: "no_checkout" });
  assert.equal(db.purchases.length, 0);
  assert.equal(db.plans.get(USER), "free");
});

test("other events are acknowledged and ignored", async () => {
  const db = memoryStore([checkout()]);
  const m = moyasar({ pay_1: paid() });
  const res = await handleMoyasarWebhook(paidEvent({ type: "payment_failed" }), { secret: SECRET, moyasar: m, store: db.store });
  assert.equal(res.status, 200);
  assert.equal(m.fetched.length, 0);
});

test("Moyasar unreachable: 5xx so the webhook is retried", async () => {
  const db = memoryStore([checkout()]);
  const res = await handleMoyasarWebhook(paidEvent({ data: { id: "pay_missing" } }), { secret: SECRET, moyasar: moyasar({}), store: db.store, log: () => {} });
  assert.equal(res.status, 502);
});

test("bad input and missing configuration", async () => {
  const db = memoryStore([checkout()]);
  const bad = new Request("https://example.test/x", { method: "POST", body: "{not json" });
  assert.equal((await handleMoyasarWebhook(bad, { secret: SECRET, moyasar: moyasar({}), store: db.store })).status, 400);
  assert.equal((await handleMoyasarWebhook(paidEvent(), { secret: undefined, moyasar: moyasar({}), store: db.store })).status, 503);
  const huge = event({ type: "payment_paid", secret_token: SECRET, data: { id: "pay_1" }, pad: "x".repeat(70_000) });
  assert.equal((await handleMoyasarWebhook(huge, { secret: SECRET, moyasar: moyasar({}), store: db.store })).status, 413);
});

test("the success page confirms a paid invoice when the webhook has not arrived", async () => {
  const c = checkout();
  const db = memoryStore([c]);
  const invoice: MoyasarInvoice = { id: "inv_1", status: "paid", url: "https://x", amount: 14900, currency: "SAR", payments: [paid({ invoice_id: undefined })] };
  assert.equal(await confirmCheckout(db.store, moyasar({}, { inv_1: invoice }), c), true);
  assert.equal(db.purchases.length, 1);
  assert.equal(c.status, "paid");
  // Then the webhook arrives: nothing new.
  const res = await handleMoyasarWebhook(paidEvent(), { secret: SECRET, moyasar: moyasar({ pay_1: paid() }), store: db.store });
  assert.deepEqual(await res.json(), { ok: true, status: "already" });
  assert.equal(db.purchases.length, 1);
});

test("compares secrets in constant time and rejects empty ones", () => {
  assert.ok(sameSecret(SECRET, SECRET));
  assert.ok(!sameSecret(`${SECRET}x`, SECRET));
  assert.ok(!sameSecret("", ""));
});
