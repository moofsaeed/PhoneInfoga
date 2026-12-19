import type { Metadata } from "next";
import Link from "next/link";
import { FaqList } from "@/components/landing/FaqList";
import { PageHeader } from "@/components/PageHeader";
import { FAQ_GROUPS } from "@/lib/faq";

export const metadata: Metadata = {
  title: "الأسئلة الشائعة",
  description: "إجابات عن البداية والأجهزة والصوت والذكاء الاصطناعي والاشتراك في اقرأ لتتكلم.",
};

export default function FaqPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_GROUPS.flatMap((g) => g.items).map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <div className="space-y-10">
      <PageHeader eyebrow="الدعم" title="الأسئلة الشائعة">
        كل ما تحتاج معرفته قبل أن تبدأ وأثناء التعلّم.
      </PageHeader>
      {FAQ_GROUPS.map((g) => (
        <section key={g.title} aria-labelledby={`faq-${g.title}`} className="grid gap-4 lg:grid-cols-[14rem_1fr]">
          <h2 id={`faq-${g.title}`} className="text-xl font-bold">
            {g.title}
          </h2>
          <FaqList items={g.items} />
        </section>
      ))}
      <p className="text-muted">
        لم تجد إجابتك؟{" "}
        <Link href="/help" className="font-semibold text-accent-strong underline-offset-4 hover:underline">
          صفحة المساعدة
        </Link>
      </p>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </div>
  );
}
