import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { BadgeGrid } from "@/components/practice/BadgeGrid";
import { ProgressSummary } from "@/components/practice/ProgressSummary";

export const metadata: Metadata = { title: "إنجازاتي", robots: { index: false } };

export default function AchievementsPage() {
  return (
    <div className="space-y-10">
      <PageHeader title="إنجازاتي">نقاطك وأوسمتك تأتي من التعلّم الحقيقي: كل خطوة تنهيها، وكل كلمة تقولها، وكل مراجعة.</PageHeader>
      <ProgressSummary />
      <section aria-labelledby="badges-title" className="space-y-4">
        <h2 id="badges-title" className="text-xl font-bold">
          الأوسمة
        </h2>
        <BadgeGrid />
      </section>
    </div>
  );
}
