import type { Metadata } from "next";
import Link from "next/link";
import { LEVEL_NAMES } from "@/components/LevelList";
import { PlacementTest, type LevelStarts } from "@/components/placement/PlacementTest";
import { Icon } from "@/components/ui/Icon";
import { LEVELS } from "@/lib/lesson-schema";
import { getAllLessons } from "@/lib/lessons";
import { LEVEL_CAN_DO } from "@/lib/placement/levels";

export const metadata: Metadata = {
  title: "اختبار تحديد المستوى",
  description: "اختبار اختياري متكيّف في المفردات والقواعد والقراءة والاستماع، يقترح لك المستوى المناسب من التمهيدي إلى C1.",
};

export default async function PlacementPage() {
  const lessons = await getAllLessons();
  const starts: LevelStarts = {};
  for (const level of LEVELS) {
    const first = lessons.find((l) => l.level === level && l.book === 1 && l.order === 1) ?? lessons.find((l) => l.level === level);
    if (first) starts[level] = first.id;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <div>
        <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-sm font-medium text-muted">
          <Icon name="target" className="h-4 w-4 text-accent" />
          اختياري · نحو ١٠ دقائق · بلا حساب
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">اختبار تحديد المستوى</h1>
        <p className="mt-2 text-muted">أجب عن أسئلة قصيرة، وسنقترح عليك المستوى الذي تبدأ منه، ثم ندخلك إلى أول درس فيه مباشرة.</p>
      </div>

      <PlacementTest starts={starts} />

      <section aria-labelledby="levels-title" className="space-y-4">
        <h2 id="levels-title" className="text-2xl font-bold">
          ماذا يقيس الاختبار؟
        </h2>
        <p className="text-muted">
          الأسئلة مبنية على الإطار الأوروبي المرجعي للغات (CEFR). لكل مستوى أسئلة في المفردات والقواعد والقراءة والاستماع، مأخوذة مما يُتوقَّع من متعلّم في ذلك المستوى.
        </p>
        <ol className="grid gap-3 sm:grid-cols-2">
          {LEVELS.map((level) => (
            <li key={level} className="card p-4">
              <p className="flex items-baseline gap-2">
                <span className="en font-display text-xl font-bold">{level}</span>
                <span className="text-sm text-muted">{LEVEL_NAMES[level]}</span>
              </p>
              <p className="mt-1 text-sm">{LEVEL_CAN_DO[level]}</p>
            </li>
          ))}
        </ol>
        <p className="text-sm text-muted">
          الاختبار مؤشّر سريع لاختيار نقطة البداية، وليس شهادة رسمية. كيف بُني ومصادره في{" "}
          <Link href="/method#placement" className="font-semibold underline underline-offset-4">
            صفحة المنهج
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
