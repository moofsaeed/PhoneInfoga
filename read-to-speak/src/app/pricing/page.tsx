import type { Metadata } from "next";
import Link from "next/link";
import { BuyButton } from "@/components/payments/BuyButton";
import { Icon } from "@/components/ui/Icon";
import { accessControlEnabled } from "@/lib/access";
import { LEVELS } from "@/lib/lesson-schema";
import { formatSAR, priceHalalas, vatIncluded, vatPercent, type ProductId } from "@/lib/payments/products";
import { whatsappNumber, whatsappOrderLink } from "@/lib/payments/manual";
import { isTestMode, paymentsEnabled } from "@/lib/payments/server";

export const metadata: Metadata = {
  title: "الخطط والأسعار",
  description: "ابدأ مجانًا بالدرس الأول من كل مستوى. اشترِ مستوى كاملًا (كتابين) أو السلسلة كلها (16 كتابًا).",
};

const LEVEL_NOTES: Record<(typeof LEVELS)[number], string> = {
  "Pre-A1": "أول الكلمات والجمل لمن يبدأ من الصفر",
  A1: "التعريف بالنفس والمواقف البسيطة",
  A2: "أساسيات الحديث اليومي",
  B1: "مواقف الحياة والعمل",
  "B1+": "تعبير أطول وأوضح",
  B2: "نقاش وآراء",
  "B2+": "طلاقة في مواضيع أعمق",
  C1: "لغة متقدّمة ودقيقة",
};

function Price({ product }: { product: ProductId }) {
  const total = priceHalalas(product);
  const vat = vatIncluded(total, vatPercent());
  return (
    <p>
      <span className="font-display text-2xl font-bold">{formatSAR(total)}</span>
      <span className="block text-xs text-muted">
        شامل ضريبة القيمة المضافة {vatPercent()}٪ ({formatSAR(vat)}) · دفعة واحدة
      </span>
    </p>
  );
}

/**
 * The WhatsApp number to order through, or null. Manual sales need accounts: the owner opens a level
 * on the buyer's account, so without Supabase there is nothing to sell (everything is already open).
 */
function orderNumber(): string | null {
  return accessControlEnabled() ? whatsappNumber() : null;
}

/** Online checkout when Moyasar is on; else a WhatsApp order link when a number is set; else a disabled button. */
function Buy({ product, label, primary = false }: { product: ProductId; label: string; primary?: boolean }) {
  if (paymentsEnabled()) return <BuyButton product={product} label={label} primary={primary} />;
  const number = orderNumber();
  if (number) {
    return (
      <a
        href={whatsappOrderLink(number, product)}
        target="_blank"
        rel="noopener noreferrer"
        className={`btn w-full ${primary ? "btn-primary" : "btn-secondary"}`}
      >
        اطلب عبر واتساب
      </a>
    );
  }
  return <BuyButton product={product} label="الدفع غير مفعّل بعد" primary={primary} disabled />;
}

export default function PricingPage() {
  const enabled = paymentsEnabled();
  const manual = !enabled && orderNumber() !== null;
  return (
    <div className="mx-auto max-w-4xl space-y-8 pt-4">
      <div>
        <h1 className="text-3xl font-bold">الخطط والأسعار</h1>
        <p className="mt-2 text-muted">
          ابدأ مجانًا. حين تشتري، تُفتح الدروس في حسابك وتبقى لك، مع نسخة كتب قابلة للطباعة.
          {enabled && " الدفع بمدى أو Apple Pay أو البطاقة الائتمانية عبر بوابة ميسّر الآمنة."}
        </p>
        {manual && (
          <div className="mt-3 rounded-xl bg-accent-soft p-4 text-sm">
            <p className="font-semibold">كيف تشتري الآن؟</p>
            <ol className="mt-2 list-inside list-decimal space-y-1">
              <li>سجّل الدخول في الموقع مرة واحدة ببريدك.</li>
              <li>اضغط «اطلب عبر واتساب» على ما تريد، وأرسل لنا بريدك الذي سجّلت به.</li>
              <li>نرسل لك طريقة التحويل، وبعده نفتح الدروس في حسابك.</li>
            </ol>
          </div>
        )}
        {enabled && isTestMode() && (
          <p className="mt-3 rounded-xl bg-accent-soft p-3 text-sm font-semibold">وضع التجربة: لا تُخصم أي مبالغ حقيقية.</p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="card flex flex-col gap-3 p-5" aria-labelledby="free">
          <h2 id="free" className="text-xl font-bold">
            مجانية
          </h2>
          <p className="flex-1 text-muted">الدرس الأول من كل مستوى من المستويات الثمانية، بكل خطواته.</p>
          <p className="font-display text-2xl font-bold">0 ر.س</p>
          <Link href="/lessons" className="btn btn-secondary w-full">
            ابدأ الآن
          </Link>
        </section>
        <section className="card flex flex-col gap-3 border-2 border-accent p-5" aria-labelledby="series">
          <h2 id="series" className="text-xl font-bold">
            السلسلة كاملة
          </h2>
          <p className="flex-1 text-muted">كل المستويات الثمانية من التمهيدي إلى C1، أي ستة عشر كتابًا بكل دروسها، وكل كتاب بنسخة للطباعة.</p>
          <Price product="series" />
          <Buy product="series" label="اشترِ السلسلة" primary />
        </section>
      </div>

      <section aria-labelledby="levels" className="space-y-3">
        <h2 id="levels" className="text-2xl font-bold">
          مستوى واحد (كتابان)
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {LEVELS.map((level) => {
            const product = `level-${level}` as const;
            return (
              <li key={level} className="card flex flex-col gap-3 p-5">
                <div>
                  <h3 className="en font-display text-xl font-bold">{level}</h3>
                  <p className="text-sm text-muted">{LEVEL_NOTES[level]}</p>
                </div>
                <Price product={product} />
                <Buy product={product} label={`اشترِ المستوى ${level}`} />
              </li>
            );
          })}
        </ul>
      </section>

      <p className="text-sm text-muted">تحتاج إلى حساب لتُحفظ مشترياتك. بعد الشراء تجد كتبك للطباعة في صفحة «حسابي».</p>
      <Link href="/lessons" className="btn btn-secondary">
        <Icon name="next" className="h-5 w-5 rotate-180" />
        العودة إلى الدروس
      </Link>
    </div>
  );
}
