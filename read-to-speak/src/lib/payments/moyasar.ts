/**
 * The only module that talks to Moyasar (https://api.moyasar.com/v1). Server code only: it is
 * given the secret key by its caller and never reads NEXT_PUBLIC_ values.
 *
 * Checkout uses a hosted invoice: we create it with the amount in halalas and send the learner to
 * its `url`, where Moyasar takes mada, Apple Pay and credit cards. Nothing here trusts the
 * browser or the webhook body: a payment counts only after it is fetched back from Moyasar with
 * the secret key and found paid, for the right amount and currency.
 *
 * Moyasar field names used here (check them against the Moyasar API docs when connecting a live
 * account): invoices { id, status, url, amount, currency, payments[] }, payments { id, status,
 * amount, currency, invoice_id, metadata }. Authentication is HTTP Basic with the secret key as
 * the user name and an empty password.
 */

export const MOYASAR_API = "https://api.moyasar.com/v1";

export type MoyasarPayment = {
  id: string;
  status: string;
  amount: number;
  currency: string;
  invoice_id?: string | null;
  metadata?: Record<string, string> | null;
};

export type MoyasarInvoice = {
  id: string;
  status: string;
  url: string;
  amount: number;
  currency: string;
  metadata?: Record<string, string> | null;
  payments?: MoyasarPayment[];
};

export type CreateInvoice = {
  amount: number;
  currency: "SAR";
  description: string;
  success_url: string;
  back_url: string;
  metadata: Record<string, string>;
};

export class MoyasarError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "MoyasarError";
  }
}

export type MoyasarClient = {
  createInvoice(input: CreateInvoice): Promise<MoyasarInvoice>;
  fetchInvoice(id: string): Promise<MoyasarInvoice>;
  fetchPayment(id: string): Promise<MoyasarPayment>;
};

/** Paid, as Moyasar reports it. `captured` is a paid payment that was authorised first. */
export function isPaidStatus(status: string | undefined): boolean {
  return status === "paid" || status === "captured";
}

const SAFE_ID = /^[A-Za-z0-9_-]{1,100}$/;

export function createMoyasarClient(secretKey: string, fetchImpl: typeof fetch = fetch, baseUrl: string = MOYASAR_API): MoyasarClient {
  const base = baseUrl.replace(/\/+$/, "");
  const auth = `Basic ${Buffer.from(`${secretKey}:`).toString("base64")}`;

  async function call<T>(path: string, init?: { method: "POST"; body: unknown }): Promise<T> {
    const res = await fetchImpl(`${base}${path}`, {
      method: init?.method ?? "GET",
      headers: { authorization: auth, accept: "application/json", ...(init && { "content-type": "application/json" }) },
      body: init ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    const text = await res.text();
    if (!res.ok) throw new MoyasarError(`Moyasar ${init?.method ?? "GET"} ${path.split("/")[1]} failed with ${res.status}: ${text.slice(0, 300)}`, res.status);
    return JSON.parse(text) as T;
  }

  function checkedId(id: string): string {
    if (!SAFE_ID.test(id)) throw new MoyasarError("invalid id", 400);
    return encodeURIComponent(id);
  }

  return {
    createInvoice: (input) => call<MoyasarInvoice>("/invoices", { method: "POST", body: input }),
    fetchInvoice: (id) => call<MoyasarInvoice>(`/invoices/${checkedId(id)}`),
    fetchPayment: (id) => call<MoyasarPayment>(`/payments/${checkedId(id)}`),
  };
}
