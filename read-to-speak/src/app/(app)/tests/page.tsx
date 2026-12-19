import type { Metadata } from "next";
import { BookTestSummary } from "@/components/booktest/BookTest";
import { PageHeader } from "@/components/PageHeader";
import { PlacementCard } from "@/components/placement/PlacementCard";

export const metadata: Metadata = { title: "اختباراتي", robots: { index: false } };

export default function TestsPage() {
  return (
    <div className="space-y-10">
      <PageHeader title="اختباراتي">نتائجك محفوظة على هذا الجهاز. لا تُحسب الاختبارات عليك؛ هي لتعرف ما ثبت معك وما يحتاج مراجعة.</PageHeader>
      <section aria-labelledby="placement-title" className="space-y-3">
        <h2 id="placement-title" className="text-xl font-bold">
          تحديد المستوى
        </h2>
        <PlacementCard />
      </section>
      <section aria-labelledby="books-title" className="space-y-3">
        <h2 id="books-title" className="text-xl font-bold">
          اختبارات نهاية الكتب
        </h2>
        <BookTestSummary />
      </section>
    </div>
  );
}
