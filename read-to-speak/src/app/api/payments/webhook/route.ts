import { handleMoyasarWebhook } from "@/lib/payments/fulfill";
import { getMoyasar, getPaymentStore } from "@/lib/payments/server";

/** Moyasar webhook (payment_paid). Set this URL and MOYASAR_WEBHOOK_SECRET in the Moyasar dashboard. */
export async function POST(req: Request): Promise<Response> {
  return handleMoyasarWebhook(req, {
    secret: process.env.MOYASAR_WEBHOOK_SECRET?.trim(),
    moyasar: getMoyasar(),
    store: getPaymentStore(),
  });
}
