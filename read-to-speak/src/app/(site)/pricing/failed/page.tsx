import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "لم يكتمل الدفع", robots: { index: false } };

export default function FailedPage() {
  return (
    <div className="mx-auto max-w-xl pt-4">
      <section className="card space-y-4 p-6">
        <h1 className="text-2xl font-bold">لم يكتمل الدفع</h1>
        <p className="text-muted">
          لم يُخصم أي مبلغ ولم يتغيّر شيء في حسابك. يمكنك المحاولة مرة أخرى، أو اختيار وسيلة دفع أخرى (مدى، Apple Pay، البطاقة الائتمانية).
        </p>
        <p className="text-sm text-muted">إن خُصم مبلغ من بطاقتك ولم تُفتح الدروس خلال دقائق، افتح صفحة «حسابي» أو تواصل معنا.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/pricing" className="btn btn-primary">
            حاول مرة أخرى
          </Link>
          <Link href="/" className="btn btn-secondary">
            الرئيسية
          </Link>
        </div>
      </section>
    </div>
  );
}
