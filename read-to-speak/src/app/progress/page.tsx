import type { Metadata } from "next";
import Link from "next/link";
import { BookTestSummary } from "@/components/booktest/BookTest";
import { BadgeGrid } from "@/components/practice/BadgeGrid";
import { PracticeDashboard } from "@/components/practice/PracticeDashboard";
import { ProgressSummary } from "@/components/practice/ProgressSummary";
import { getAllLessons } from "@/lib/lessons";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "تقدّمي", robots: { index: false } };

export default async function ProgressPage() {
  const lessons = (await getAllLessons()).map((l) => ({ id: l.id, titleAr: l.titleAr, title: l.title, level: l.level }));
  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">تقدّمي</h1>
        <p className="mt-2 text-muted">
          نقاطك وأوسمتك تأتي من التعلّم الحقيقي: كل خطوة تنهيها، وكل كلمة تقولها، وكل مراجعة.
          {isSupabaseConfigured() && (
            <>
              {" "}
              يُحفظ تقدّمك في حسابك على كل أجهزتك؛ ترى اشتراكك ومحاولاتك في{" "}
              <Link href="/me" className="underline underline-offset-4">
                حسابي
              </Link>
              .
            </>
          )}
        </p>
      </div>
      <ProgressSummary />
      <PracticeDashboard lessons={lessons} />
      <section aria-labelledby="tests-title" className="space-y-4">
        <h2 id="tests-title" className="text-2xl font-bold sm:text-3xl">
          اختبارات نهاية الكتب
        </h2>
        <BookTestSummary />
      </section>
      <section aria-labelledby="badges-title" className="space-y-4">
        <h2 id="badges-title" className="text-2xl font-bold sm:text-3xl">
          الأوسمة
        </h2>
        <BadgeGrid />
      </section>
    </div>
  );
}
