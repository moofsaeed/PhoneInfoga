import type { Metadata } from "next";
import { LevelList } from "@/components/LevelList";
import { PlacementBanner, type LevelStarts } from "@/components/placement/PlacementTest";
import { LEVELS } from "@/lib/lesson-schema";
import { getAllLessons } from "@/lib/lessons";

export const metadata: Metadata = {
  title: "الدروس",
  description: "ثمانية مستويات من التمهيدي إلى C1، لكل مستوى كتابان، وكل كتاب عشرة دروس.",
};

export default async function LessonsPage() {
  const lessons = await getAllLessons();
  const starts: LevelStarts = {};
  for (const level of LEVELS) {
    const first = lessons.find((l) => l.level === level && l.book === 1 && l.order === 1);
    if (first) starts[level] = first.id;
  }
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">الدروس</h1>
        <p className="mt-2 text-muted">ثمانية مستويات × كتابان × عشرة دروس، من التمهيدي لمن يبدأ من الصفر إلى C1. افتح الكتاب لترى دروسه، وتقدّمك يظهر بجانب كل درس.</p>
      </div>
      <PlacementBanner starts={starts} />
      <LevelList lessons={lessons} />
    </div>
  );
}
