import Link from "next/link";
import { LessonStatus } from "@/components/LessonStatus";
import { Icon } from "@/components/ui/Icon";
import { LEVELS, type Level } from "@/lib/lesson-schema";
import { getAllLessons } from "@/lib/lessons";
import { METHOD } from "@/lib/method";

const LEVEL_NAMES: Record<Level, string> = {
  A2: "أساسي",
  B1: "متوسط",
  "B1+": "متوسط متقدّم",
  B2: "فوق المتوسط",
  "B2+": "فوق المتوسط المتقدّم",
  C1: "متقدّم",
};

export default function HomePage() {
  const lessons = getAllLessons();
  const first = lessons[0];

  return (
    <div className="space-y-14">
      <section className="pt-4 sm:pt-10">
        <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-sm font-medium text-muted">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-accent" />
          دورة تحدّث إنجليزي من <span className="en font-semibold text-ink">A2</span> إلى <span className="en font-semibold text-ink">C1</span>
        </p>
        <h1 className="max-w-3xl text-4xl font-bold sm:text-6xl">
          اللي تتعلمه اليوم،
          <br />
          <span className="relative inline-block">
            تتكلم فيه اليوم.
            <span aria-hidden="true" className="absolute inset-x-0 -bottom-1 h-2 rounded-full bg-accent" />
          </span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-muted">
          «اقرأ لتتكلم» دورة منظّمة للبالغين الناطقين بالعربية: ستة مستويات، ولكل مستوى كتابان، وكل درس نص قصير وخمس كلمات جديدة.
          القاعدة الوحيدة: كل كلمة جديدة تقابلها، تستخدمها في الكلام في الجلسة نفسها.
        </p>
        {first && (
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/lesson/${first.id}`} className="btn btn-primary text-lg">
              ابدأ الدرس الأول
              <Icon name="next" />
            </Link>
            <a href="#levels" className="btn btn-secondary text-lg">
              تصفّح المستويات
            </a>
          </div>
        )}
      </section>

      <section aria-labelledby="method-title">
        <h2 id="method-title" className="text-2xl font-bold sm:text-3xl">
          الطريقة في ست خطوات
        </h2>
        <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {METHOD.map((step, i) => (
            <li key={step.id} className="card flex gap-4 p-5">
              <span
                aria-hidden="true"
                className="en flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink font-display text-lg font-bold text-ground"
              >
                {i + 1}
              </span>
              <div>
                <h3 className="text-lg font-bold">
                  <span className="sr-only">الخطوة {i + 1}: </span>
                  {step.title}
                </h3>
                <p className="mt-1 text-muted">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="levels" aria-labelledby="levels-title" className="scroll-mt-20">
        <h2 id="levels-title" className="text-2xl font-bold sm:text-3xl">
          المستويات والدروس
        </h2>
        <p className="mt-2 text-muted">ستة مستويات × كتابان. الدروس المتاحة تظهر كروابط، والباقي قيد الإعداد.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {LEVELS.map((level) => (
            <article key={level} className="card overflow-hidden" aria-labelledby={`level-${level}`}>
              <header className="flex items-baseline justify-between gap-2 border-b border-line bg-surface-2 px-5 py-3">
                <h3 id={`level-${level}`} className="text-xl font-bold">
                  <span className="en">{level}</span>
                </h3>
                <span className="text-sm text-muted">{LEVEL_NAMES[level]}</span>
              </header>
              <div className="divide-y divide-line">
                {([1, 2] as const).map((book) => {
                  const items = lessons.filter((l) => l.level === level && l.book === book);
                  return (
                    <div key={book} className="px-5 py-3">
                      <h4 className="text-sm font-semibold text-muted">الكتاب {book === 1 ? "الأول" : "الثاني"}</h4>
                      {items.length === 0 ? (
                        <p className="mt-1 text-sm text-muted">قريبًا</p>
                      ) : (
                        <ul className="mt-2 space-y-2">
                          {items.map((l) => (
                            <li key={l.id}>
                              <Link
                                href={`/lesson/${l.id}`}
                                className="group flex min-h-11 items-center justify-between gap-3 rounded-xl border border-line px-3 py-2 hover:border-ink"
                              >
                                <span className="min-w-0">
                                  <span className="block font-semibold">
                                    <span className="text-muted">{l.order}. </span>
                                    {l.titleAr}
                                  </span>
                                  <span className="en block truncate text-sm text-muted">{l.title}</span>
                                </span>
                                <LessonStatus lessonId={l.id} wordCount={l.words.length} />
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
