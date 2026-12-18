import type { Metadata } from "next";
import Link from "next/link";
import { BuyButton } from "@/components/payments/BuyButton";
import { Icon } from "@/components/ui/Icon";
import { LEVELS } from "@/lib/lesson-schema";
import { formatSAR, priceHalalas, vatIncluded, vatPercent, type ProductId } from "@/lib/payments/products";
import { isTestMode, paymentsEnabled } from "@/lib/payments/server";

export const metadata: Metadata = {
  title: "الخطط والأسعار",
  description: "ابدأ مجانًا بالدرس الأول من كل مستوى. اشترِ مستوى كاملًا (كتابين) أو السلسلة كلها (12 كتابًا).",
};

const LEVEL_NOTES: Record<(typeof LEVELS)[number], string> = {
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

export default function PricingPage() {
  const enabled = paymentsEnabled();
  const buyLabel = enabled ? "اشترِ الآن" : "الدفع غير مفعّل بعد";
  return (
    <div className="mx-auto max-w-4xl space-y-8 pt-4">
      <div>
        <h1 className="text-3xl font-bold">الخطط والأسعار</h1>
        <p className="mt-2 text-muted">
          ابدأ مجانًا. حين تشتري، تُفتح الدروس في حسابك مباشرة وتبقى لك، مع نسخة كتب قابلة للطباعة. الدفع بمدى أو Apple Pay أو البطاقة الائتمانية عبر
          بوابة ميسّر الآمنة.
        </p>
        {enabled && isTestMode() && (
          <p className="mt-3 rounded-xl bg-accent-soft p-3 text-sm font-semibold">وضع التجربة: لا تُخصم أي مبالغ حقيقية.</p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="card flex flex-col gap-3 p-5" aria-labelledby="free">
          <h2 id="free" className="text-xl font-bold">
            مجانية
          </h2>
          <p className="flex-1 text-muted">الدرس الأول من كل مستوى من المستويات الستة، بكل خطواته.</p>
          <p className="font-display text-2xl font-bold">0 ر.س</p>
          <Link href="/#levels" className="btn btn-secondary w-full">
            ابدأ الآن
          </Link>
        </section>
        <section className="card flex flex-col gap-3 border-2 border-accent p-5" aria-labelledby="series">
          <h2 id="series" className="text-xl font-bold">
            السلسلة كاملة
          </h2>
          <p className="flex-1 text-muted">كل المستويات الستة من A2 إلى C1، أي اثنا عشر كتابًا بكل دروسها، وكل كتاب بنسخة للطباعة.</p>
          <Price product="series" />
          <BuyButton product="series" label={enabled ? "اشترِ السلسلة" : buyLabel} primary disabled={!enabled} />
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
                <BuyButton product={product} label={enabled ? `اشترِ المستوى ${level}` : buyLabel} disabled={!enabled} />
              </li>
            );
          })}
        </ul>
      </section>

      <p className="text-sm text-muted">تحتاج إلى حساب لتُحفظ مشترياتك. بعد الدفع تجد كتبك للطباعة في صفحة «حسابي».</p>
      <Link href="/#levels" className="btn btn-secondary">
        <Icon name="next" className="h-5 w-5 rotate-180" />
        العودة إلى الدروس
      </Link>
    </div>
  );
}
