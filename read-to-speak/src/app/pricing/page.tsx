import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

export const metadata: Metadata = {
  title: "الخطط",
  description: "الخطة المجانية تفتح الدرس الأول من كل مستوى. افتح مستوى كاملًا أو السلسلة كلها.",
};

const PLANS = [
  { name: "مجانية", detail: "الدرس الأول من كل مستوى من المستويات الستة.", note: "متاحة الآن" },
  { name: "مستوى واحد", detail: "كل دروس مستوى واحد: الكتابان كاملان.", note: "الدفع قريبًا" },
  { name: "السلسلة كاملة", detail: "كل الدروس من A2 إلى C1، مع حفظ تقدّمك على كل أجهزتك.", note: "الدفع قريبًا" },
];

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 pt-4">
      <div>
        <h1 className="text-3xl font-bold">الخطط</h1>
        <p className="mt-2 text-muted">ابدأ مجانًا. الدفع الإلكتروني يُضاف قريبًا، وحين يُفعّل تُفتح الدروس في حسابك مباشرة.</p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-3">
        {PLANS.map((p) => (
          <li key={p.name} className="card flex flex-col gap-2 p-5">
            <h2 className="text-xl font-bold">{p.name}</h2>
            <p className="flex-1 text-muted">{p.detail}</p>
            <span className="text-sm font-semibold">{p.note}</span>
          </li>
        ))}
      </ul>
      <Link href="/#levels" className="btn btn-secondary">
        <Icon name="next" className="h-5 w-5 rotate-180" />
        العودة إلى الدروس
      </Link>
    </div>
  );
}
