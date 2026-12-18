import { LEVELS, type Level } from "../lesson-schema";

/**
 * What can be bought, and for how much. Prices are VAT-inclusive, in halalas (1 SAR = 100),
 * and come from the environment so they can change without touching components:
 *   PRICE_LEVEL_HALALAS   one level (its 2 books)     default 14900 (149 SAR)
 *   PRICE_SERIES_HALALAS  the full series (12 books)  default 59900 (599 SAR)
 *   VAT_PERCENT           shown on the pricing page    default 15
 * Server code only: these are not NEXT_PUBLIC_ values.
 */

export type ProductId = "series" | `level-${Level}`;

export const PRODUCT_IDS: readonly ProductId[] = ["series", ...LEVELS.map((l) => `level-${l}` as const)];

export const DEFAULT_PRICES = { level: 14_900, series: 59_900 } as const;
/** Moyasar's smallest charge is 1 SAR. */
const MIN_HALALAS = 100;

type Env = Record<string, string | undefined>;

export function parseProduct(value: unknown): ProductId | null {
  return typeof value === "string" && (PRODUCT_IDS as readonly string[]).includes(value) ? (value as ProductId) : null;
}

export function productLevel(product: ProductId): Level | null {
  return product === "series" ? null : (product.slice("level-".length) as Level);
}

function readHalalas(raw: string | undefined, fallback: number, name: string): number {
  if (raw === undefined || raw.trim() === "") return fallback;
  const n = Number(raw);
  if (Number.isInteger(n) && n >= MIN_HALALAS) return n;
  console.error(`[payments] ${name}="${raw}" is not a whole number of halalas >= ${MIN_HALALAS}; using ${fallback}.`);
  return fallback;
}

export function priceHalalas(product: ProductId, env: Env = process.env): number {
  return product === "series"
    ? readHalalas(env.PRICE_SERIES_HALALAS, DEFAULT_PRICES.series, "PRICE_SERIES_HALALAS")
    : readHalalas(env.PRICE_LEVEL_HALALAS, DEFAULT_PRICES.level, "PRICE_LEVEL_HALALAS");
}

export function vatPercent(env: Env = process.env): number {
  const n = Number(env.VAT_PERCENT ?? 15);
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : 15;
}

/** The VAT included in a VAT-inclusive total, in halalas. */
export function vatIncluded(totalHalalas: number, percent: number): number {
  return Math.round((totalHalalas * percent) / (100 + percent));
}

export function formatSAR(halalas: number): string {
  return new Intl.NumberFormat("ar-SA", { style: "currency", currency: "SAR", minimumFractionDigits: 2 }).format(halalas / 100);
}

export function productLabel(product: ProductId): string {
  const level = productLevel(product);
  return level ? `المستوى ${level} (كتابان)` : "السلسلة كاملة (12 كتابًا)";
}

/** profiles.plan after buying `product`, never lower than what the learner already has. */
export function planAfter(current: string | null | undefined, product: ProductId): "level" | "series" {
  if (current === "series" || product === "series") return "series";
  return "level";
}
