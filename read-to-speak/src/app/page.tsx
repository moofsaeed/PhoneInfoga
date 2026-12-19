import Link from "next/link";
import { LEVEL_NAMES } from "@/components/LevelList";
import { HomeSwitch } from "@/components/practice/HomeSwitch";
import { PracticeDashboard } from "@/components/practice/PracticeDashboard";
import { Icon } from "@/components/ui/Icon";
import { LEVELS } from "@/lib/lesson-schema";
import { getAllLessons } from "@/lib/lessons";
import { METHOD } from "@/lib/method";

export default async function HomePage() {
  const lessons = await getAllLessons();
  const first = lessons[0];
  const refs = lessons.map((l) => ({ id: l.id, titleAr: l.titleAr, title: l.title, level: l.level }));

  const welcome = (
    <section className="hero-band px-5 py-10 sm:px-10 sm:py-16">
      <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-sm font-medium text-muted">
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-accent" />
        دورة تحدّث إنجليزي من الصفر حتى <span className="en font-semibold text-ink">C1</span>
      </p>
      <h1 className="max-w-3xl text-4xl font-bold sm:text-6xl">
        اللي تتعلمه اليوم،
        <br />
        <span className="relative inline-block">
          تتكلم فيه اليوم.
          <span aria-hidden="true" className="absolute inset-x-0 -bottom-1 -z-10 h-3 rounded-full bg-accent/70" />
        </span>
      </h1>
      <p className="mt-6 max-w-2xl text-lg text-muted">
        دورة منظّمة للبالغين الناطقين بالعربية: ثمانية مستويات من التمهيدي حتى المتقدّم، وكل درس نص قصير وخمس كلمات جديدة تقولها بصوتك في نفس الجلسة، ثم تراجعها في الأيام التالية حتى
        تثبت.
      </p>
      {first && (
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={`/lesson/${first.id}`} className="btn btn-primary text-lg">
            ابدأ الدرس الأول مجانًا
            <Icon name="next" />
          </Link>
          <Link href="/placement" className="btn btn-secondary text-lg">
            <Icon name="target" />
            حدّد مستواك
          </Link>
          <Link href="/lessons" className="btn btn-ghost text-lg">
            تصفّح الدروس
          </Link>
        </div>
      )}
      <p className="mt-3 text-sm text-muted">اختبار تحديد المستوى اختياري (نحو ١٠ دقائق)، أو ابدأ من المستوى التمهيدي إن كنت مبتدئًا تمامًا.</p>
      <ul className="mt-10 grid max-w-2xl grid-cols-3 gap-3 text-center">
        {[
          { n: String(lessons.length), t: "درسًا" },
          { n: String(lessons.length * 5), t: "كلمة تقولها" },
          { n: String(LEVELS.length), t: "مستويات" },
        ].map((s) => (
          <li key={s.t} className="rounded-2xl border border-line bg-surface/70 p-3">
            <span className="en block font-display text-2xl font-bold sm:text-3xl">{s.n}</span>
            <span className="text-sm text-muted">{s.t}</span>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className="space-y-14">
      <HomeSwitch welcome={welcome} dashboard={<PracticeDashboard lessons={refs} />} />

      <section aria-labelledby="method-title">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="method-title" className="text-2xl font-bold sm:text-3xl">
            الطريقة في ست خطوات
          </h2>
          <Link href="/method" className="inline-flex min-h-11 items-center gap-1 font-semibold underline-offset-4 hover:underline">
            <Icon name="flask" />
            لماذا تنجح؟ المنهج العلمي
          </Link>
        </div>
        <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {METHOD.map((step, i) => (
            <li key={step.id} className="card flex gap-4 p-5">
              <span aria-hidden="true" className="en grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink font-display text-lg font-bold text-ground">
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
          <li className="card hero-card flex gap-4 p-5 sm:col-span-2 lg:col-span-3">
            <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent text-accent-ink">
              <Icon name="cards" />
            </span>
            <div>
              <h3 className="text-lg font-bold">ثم: مراجعة يومية</h3>
              <p className="mt-1 text-muted">كل كلمة قلتها تعود إليك بعد يوم، ثم ٣ أيام، ثم أسبوع، ثم أطول، حتى تصبح جزءًا من كلامك.</p>
            </div>
          </li>
        </ol>
      </section>

      <section aria-labelledby="levels-title">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="levels-title" className="text-2xl font-bold sm:text-3xl">
            المستويات
          </h2>
          <Link href="/lessons" className="inline-flex min-h-11 items-center gap-1 font-semibold underline-offset-4 hover:underline">
            كل الدروس
            <Icon name="next" />
          </Link>
        </div>
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {LEVELS.map((level, i) => {
            const count = lessons.filter((l) => l.level === level).length;
            return (
              <li key={level}>
                <Link href={`/lessons#level-${level}`} className="card flex h-full flex-col p-4 hover:border-ink">
                  <span className="en font-display text-3xl font-bold">{level}</span>
                  <span className="mt-1 font-semibold">{LEVEL_NAMES[level]}</span>
                  <span className="text-sm text-muted">{count} درسًا</span>
                  <span aria-hidden="true" className="mt-3 flex gap-1">
                    {LEVELS.map((_, j) => (
                      <span key={j} className={`h-1.5 flex-1 rounded-full ${j <= i ? "bg-accent" : "bg-surface-2"}`} />
                    ))}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
