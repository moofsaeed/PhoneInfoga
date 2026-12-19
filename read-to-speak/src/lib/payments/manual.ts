import { formatSAR, priceHalalas, productLabel, type ProductId } from "./products";

type Env = Record<string, string | undefined>;

/**
 * Manual sales: before online payments are on, the pricing page sends buyers to the owner's
 * WhatsApp. WHATSAPP_NUMBER is set in the host's environment, never in the code.
 *
 * Returns the number as wa.me expects it (international, digits only), or null when unset or
 * not a phone number. A Saudi mobile written locally (05XXXXXXXX) becomes 9665XXXXXXXX.
 */
export function whatsappNumber(env: Env = process.env): string | null {
  let digits = (env.WHATSAPP_NUMBER ?? "").replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  // "+966 05…" keeps the local trunk zero after the country code; drop it.
  if (digits.startsWith("9660")) digits = `966${digits.slice(4)}`;
  if (/^05\d{8}$/.test(digits)) digits = `966${digits.slice(1)}`;
  else if (/^5\d{8}$/.test(digits)) digits = `966${digits}`;
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : null;
}

/** A wa.me link with a ready message naming the product and its price. */
export function whatsappOrderLink(number: string, product: ProductId, env: Env = process.env): string {
  const text = `السلام عليكم، أريد شراء ${productLabel(product)} من «اقرأ لتتكلم» بسعر ${formatSAR(priceHalalas(product, env))}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
