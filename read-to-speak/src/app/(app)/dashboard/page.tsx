import type { Metadata } from "next";
import Link from "next/link";
import { ContinueCard, Greeting, NextActions } from "@/components/dashboard/Dashboard";
import { PracticeDashboard } from "@/components/practice/PracticeDashboard";
import { ProgressSummary } from "@/components/practice/ProgressSummary";
import { getAllLessons } from "@/lib/lessons";
import type { LessonRef } from "@/lib/progress/next-steps";

export const metadata: Metadata = { title: "لوحتي", robots: { index: false } };

export default async function DashboardPage() {
  const lessons: LessonRef[] = (await getAllLessons()).map((l) => ({ id: l.id, titleAr: l.titleAr, title: l.title, level: l.level, book: l.book, order: l.order }));
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">لوحتي</h1>
        <Greeting />
      </div>
      <ContinueCard lessons={lessons} />
      <NextActions lessons={lessons} />
      <PracticeDashboard />
      <section aria-labelledby="totals-title" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="totals-title" className="text-xl font-bold">
            مجموعك حتى الآن
          </h2>
          <Link href="/achievements" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent-strong underline-offset-4 hover:underline">
            إنجازاتي
          </Link>
        </div>
        <ProgressSummary />
      </section>
    </div>
  );
}
