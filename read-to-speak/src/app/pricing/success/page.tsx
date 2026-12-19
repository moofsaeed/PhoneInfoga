import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/components/ui/Icon";
import { confirmCheckout } from "@/lib/payments/fulfill";
import { parseProduct, productLabel, productLevel } from "@/lib/payments/products";
import { getMoyasar, getOwnCheckout, getPaymentStore } from "@/lib/payments/server";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "تم الدفع", robots: { index: false } };

export default function SuccessPage({ searchParams }: PageProps<"/pricing/success">) {
  return (
    <div className="mx-auto max-w-xl pt-4">
      <Suspense fallback={<div className="card h-48 animate-pulse" aria-busy="true" />}>
        <Result searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Result({ searchParams }: { searchParams: PageProps<"/pricing/success">["searchParams"] }) {
  const params = await searchParams;
  const checkoutId = typeof params.checkout === "string" ? params.checkout : "";
  const user = await getCurrentUser();
  if (!user) redirect(`/signin?next=${encodeURIComponent(`/pricing/success?checkout=${checkoutId}`)}`);

  const checkout = await getOwnCheckout(checkoutId, user.id).catch(() => null);
  if (!checkout) {
    return (
      <section className="card space-y-4 p-6">
        <h1 className="text-2xl font-bold">لم نجد عملية الدفع</h1>
        <p className="text-muted">إن دفعت للتو، افتح صفحة «حسابي» بعد دقيقة. وإن لم تظهر مشترياتك، تواصل معنا.</p>
        <Link href="/me" className="btn btn-primary">
          حسابي
        </Link>
      </section>
    );
  }

  // The webhook usually got here first. If not, ask Moyasar about this checkout's invoice.
  let paidNow = checkout.status === "paid";
  if (!paidNow) {
    const store = getPaymentStore();
    const moyasar = getMoyasar();
    if (store && moyasar) {
      paidNow = await confirmCheckout(store, moyasar, checkout).catch((e: unknown) => {
        console.error(`[payments] success page: ${e instanceof Error ? e.message : String(e)}`);
        return false;
      });
    }
  }

  const product = parseProduct(checkout.product);
  const level = product ? productLevel(product) : null;
  if (!paidNow) {
    return (
      <section className="card space-y-4 p-6" aria-live="polite">
        <h1 className="text-2xl font-bold">نتحقّق من الدفع…</h1>
        <p className="text-muted">لم يصلنا تأكيد الدفع بعد. يستغرق ذلك عادة ثواني. حدّث الصفحة بعد قليل.</p>
        <div className="flex flex-wrap gap-3">
          <Link href={`/pricing/success?checkout=${checkout.id}`} className="btn btn-primary" prefetch={false}>
            <Icon name="refresh" className="h-5 w-5" />
            تحديث
          </Link>
          <Link href="/pricing" className="btn btn-secondary">
            الأسعار
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="card space-y-4 p-6">
      <p className="flex h-12 w-12 items-center justify-center rounded-full bg-success-soft text-success" aria-hidden="true">
        <Icon name="check" className="h-7 w-7" />
      </p>
      <h1 className="text-2xl font-bold">تم الدفع، شكرًا لك</h1>
      <p>
        {product ? productLabel(product) : "مشترياتك"} متاح الآن في حسابك. كل درس تفتحه يُحفظ تقدّمك فيه على كل أجهزتك.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link href="/lessons" className="btn btn-primary">
          ابدأ الدروس
        </Link>
        <Link href={level ? `/books/${encodeURIComponent(level)}` : "/me"} className="btn btn-secondary">
          {level ? "كتب المستوى للطباعة" : "كتبك للطباعة في «حسابي»"}
        </Link>
      </div>
    </section>
  );
}
