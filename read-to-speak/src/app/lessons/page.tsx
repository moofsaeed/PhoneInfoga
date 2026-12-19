import type { Metadata } from "next";
import { LevelList } from "@/components/LevelList";
import { getAllLessons } from "@/lib/lessons";

export const metadata: Metadata = {
  title: "الدروس",
  description: "ستة مستويات من A2 إلى C1، لكل مستوى كتابان، وكل كتاب عشرة دروس.",
};

export default async function LessonsPage() {
  const lessons = await getAllLessons();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">الدروس</h1>
        <p className="mt-2 text-muted">ستة مستويات × كتابان × عشرة دروس. افتح الكتاب لترى دروسه، وتقدّمك يظهر بجانب كل درس.</p>
      </div>
      <LevelList lessons={lessons} />
    </div>
  );
}
