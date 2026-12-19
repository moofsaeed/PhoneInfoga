import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { isFreeLesson } from "@/lib/access";
import { LEVEL_NAMES, LEVEL_NOTES } from "@/lib/level-names";
import { LEVELS } from "@/lib/lesson-schema";
import { getAllLessons } from "@/lib/lessons";
import { LEVEL_CAN_DO } from "@/lib/placement/levels";

export const metadata: Metadata = {
  title: "المستويات",
  description: "ثمانية مستويات من التمهيدي إلى C1 وفق الإطار الأوروبي المرجعي: ماذا تستطيع أن تفعل في كل مستوى، وما مواضيع دروسه.",
};

export default async function LevelsPage() {
  const lessons = await getAllLessons();
  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="المنهج"
        title="ثمانية مستويات، من أول كلمة إلى C1"
        actions={
          <Link href="/placement" className="btn btn-secondary">
            <Icon name="target" />
            حدّد مستواك
          </Link>
        }
      >
        المستويات مبنية على الإطار الأوروبي المرجعي (CEFR). لكل مستوى كتابان، ولكل كتاب عشرة دروس.
      </PageHeader>
      <nav aria-label="المستويات" className="flex flex-wrap gap-2">
        {LEVELS.map((level) => (
          <a key={level} href={`#${encodeURIComponent(level)}`} className="chip min-h-11">
            <span className="en font-semibold">{level}</span>
          </a>
        ))}
      </nav>
      <ol className="space-y-6">
        {LEVELS.map((level, i) => {
          const inLevel = lessons.filter((l) => l.level === level);
          const free = inLevel.find(isFreeLesson);
          const words = inLevel.reduce((n, l) => n + l.words.length, 0);
          return (
            <li key={level} id={level} className="card scroll-mt-24 overflow-hidden">
              <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[18rem_1fr]">
                <div>
                  <p className="text-sm text-muted">
                    المستوى <span className="en">{i + 1}</span> من <span className="en">{LEVELS.length}</span>
                  </p>
                  <h2 className="mt-1 flex items-baseline gap-2 text-2xl font-bold">
                    <span className="en font-display">{level}</span>
                    <span className="text-lg text-muted">{LEVEL_NAMES[level]}</span>
                  </h2>
                  <p className="mt-2 font-semibold">{LEVEL_NOTES[level]}</p>
                  <p className="mt-2 text-sm text-muted">{LEVEL_CAN_DO[level]}</p>
                  <p className="mt-3 flex flex-wrap gap-2 text-sm">
                    <span className="badge">
                      <span className="en">{inLevel.length}</span> درسًا
                    </span>
                    <span className="badge">
                      <span className="en">{words}</span> كلمة
                    </span>
                  </p>
                  {free && (
                    <Link href={`/lesson/${free.id}`} className="btn btn-primary mt-4 w-full sm:w-auto">
                      جرّب درسًا مجانيًا
                    </Link>
                  )}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {([1, 2] as const).map((book) => (
                    <div key={book}>
                      <h3 className="font-bold">{book === 1 ? "الكتاب الأول" : "الكتاب الثاني"}</h3>
                      <ol className="mt-2 space-y-1 text-sm">
                        {inLevel
                          .filter((l) => l.book === book)
                          .map((l) => (
                            <li key={l.id} className="flex gap-2">
                              <span className="en w-5 shrink-0 text-muted">{l.order}</span>
                              <span>{l.titleAr}</span>
                            </li>
                          ))}
                      </ol>
                    </div>
                  ))}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="text-muted">
        الأسعار في{" "}
        <Link href="/pricing" className="font-semibold text-accent-strong underline-offset-4 hover:underline">
          صفحة الأسعار
        </Link>
        .
      </p>
    </div>
  );
}
