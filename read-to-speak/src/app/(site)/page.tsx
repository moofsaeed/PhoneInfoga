import Link from "next/link";
import { LessonDemo, type DemoWord } from "@/components/landing/LessonDemo";
import { FaqList } from "@/components/landing/FaqList";
import { Icon, type IconName } from "@/components/ui/Icon";
import { isFreeLesson } from "@/lib/access";
import { FAQ_SHORT } from "@/lib/faq";
import { LEVELS, type Lesson } from "@/lib/lesson-schema";
import { LEVEL_NAMES, LEVEL_NOTES } from "@/lib/level-names";
import { getAllLessons } from "@/lib/lessons";
import { METHOD } from "@/lib/method";
import { formatSAR, priceHalalas } from "@/lib/payments/products";
import { segmentText, splitSentences } from "@/lib/words";

const STEP_ICONS: Record<(typeof METHOD)[number]["id"], IconName> = {
  listen: "headphones",
  shadow: "repeat",
  read: "reading",
  words: "cards",
  speak: "mic",
  chat: "chat",
};

const COMPARISON = [
  { old: "تحفظ قوائم كلمات ثم تنساها", now: "تقول كل كلمة جديدة بصوتك في الجلسة نفسها" },
  { old: "القواعد أولًا والكلام مؤجّل", now: "تتكلّم من الدرس الأول، والقواعد داخل نصوص حقيقية" },
  { old: "تصحيح نادر ومتأخر", now: "تصحيح فوري لما تقوله، مع شرح الأخطاء بالعربية" },
  { old: "مراجعة عشوائية أو لا مراجعة", now: "مراجعة متباعدة تعيد الكلمة قبل أن تنساها" },
  { old: "لا تعرف أين تقف", now: "اختبار تحديد مستوى، واختبار في نهاية كل كتاب" },
];

const FEATURES: { icon: IconName; title: string; body: string; wide?: boolean }[] = [
  { icon: "target", title: "جدول تتبّع الكلمات", body: "بجانب كل درس جدول صغير يمتلئ تلقائيًا كلما استخدمت كلمة جديدة في التحدّث أو المحادثة.", wide: true },
  { icon: "mic", title: "تصحيح ذكي للكلام", body: "أجب بصوتك أو بالكتابة، واحصل على تصحيح وصياغة أطبع وشرح بالعربية." },
  { icon: "chat", title: "شريك محادثة", body: "حوار حول موضوع الدرس يدفعك لاستخدام الكلمات التي لم تقلها بعد." },
  { icon: "cards", title: "مراجعة متباعدة", body: "الكلمات تعود بعد يوم، ثم ثلاثة، ثم أسبوع… حتى تصبح راسخة." },
  { icon: "tests", title: "اختبارات تقيس تقدّمك", body: "تحديد مستوى متكيّف، واختبار من ٢٠ سؤالًا في نهاية كل كتاب من الكتب الستة عشر.", wide: true },
  { icon: "flame", title: "عادة يومية", body: "هدف يومي ونقاط وسلسلة أيام، مع يوم مسموح في الأسبوع حتى لا تنكسر السلسلة." },
  { icon: "globe", title: "على كل أجهزتك", body: "من المتصفح على الجوال أو الكمبيوتر، بمظهر فاتح وداكن، وتقدّمك محفوظ في حسابك." },
];

/** Two or three opening sentences of a free lesson that contain at least two of its new words. */
function demoFrom(lesson: Lesson): { text: string; words: DemoWord[] } {
  const sentences = splitSentences(lesson.text.split(/\n\s*\n/)[0]);
  let text = "";
  for (const s of sentences.slice(0, 3)) {
    text = text ? `${text} ${s}` : s;
    const found = new Set(segmentText(text, lesson.words).flatMap((seg) => (seg.type === "word" ? [seg.wordIndex] : [])));
    if (found.size >= 2) break;
  }
  const used = [...new Set(segmentText(text, lesson.words).flatMap((seg) => (seg.type === "word" ? [seg.wordIndex] : [])))];
  const words = used.map((i) => lesson.words[i]);
  return { text, words: words.map((w) => ({ word: w.word, forms: w.forms, meaningAr: w.meaningAr })) };
}

export default async function LandingPage() {
  const lessons = await getAllLessons();
  const first = lessons[0];
  const demoLesson = lessons.find((l) => l.level === "A2" && isFreeLesson(l)) ?? first;
  const demo = demoLesson ? demoFrom(demoLesson) : null;
  const books = new Set(lessons.map((l) => `${l.level}-${l.book}`)).size;
  const startHref = first ? `/lesson/${first.id}` : "/free";

  return (
    <div className="space-y-24 sm:space-y-28">
      {/* Hero */}
      <section className="relative grid items-center gap-10 pt-4 lg:grid-cols-[1.1fr_1fr] lg:pt-10">
        <div aria-hidden="true" className="dots pointer-events-none absolute -inset-x-4 -top-6 bottom-0 -z-10 [mask-image:radial-gradient(70%_60%_at_70%_30%,black,transparent)]" />
        <div>
          <p className="eyebrow">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-highlight" />
            رحلتك من أول كلمة حتى <span className="en text-ink">C1</span>
          </p>
          <h1 className="mt-5 text-4xl font-bold leading-[1.25] sm:text-5xl lg:text-[3.4rem]">
            لا تكتفِ بتعلّم الإنجليزية…
            <br />
            <span className="text-accent-strong">ابدأ بالتحدّث بها.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            رحلة تعليمية ذكية تبدأ من أول كلمة وتصل بك إلى ممارسة الإنجليزية بثقة، من خلال القراءة والاستماع والترديد والمحادثة اليومية.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={startHref} className="btn btn-primary btn-lg">
              ابدأ التعلّم مجانًا
              <Icon name="next" />
            </Link>
            <Link href="/placement" className="btn btn-secondary btn-lg">
              <Icon name="target" />
              حدّد مستواك
            </Link>
          </div>
          <p className="mt-3 text-sm text-muted">الدرس الأول من كل مستوى مجاني. اختبار المستوى اختياري (نحو ١٠ دقائق).</p>
          <ul className="mt-10 grid max-w-lg grid-cols-4 gap-2 text-center">
            {[
              { n: lessons.length, t: "درسًا" },
              { n: lessons.reduce((s, l) => s + l.words.length, 0), t: "كلمة" },
              { n: books, t: "كتابًا" },
              { n: LEVELS.length, t: "مستويات" },
            ].map((s) => (
              <li key={s.t}>
                <span className="en block font-display text-2xl font-bold sm:text-3xl">{s.n}</span>
                <span className="text-xs text-muted sm:text-sm">{s.t}</span>
              </li>
            ))}
          </ul>
        </div>
        {demoLesson && demo && (
          <LessonDemo lessonId={demoLesson.id} level={demoLesson.level} title={demoLesson.titleAr} text={demo.text} words={demo.words} />
        )}
      </section>

      {/* Six steps */}
      <section aria-labelledby="steps-title">
        <SectionHead eyebrow="طريقة التعلّم" title="ست خطوات في كل درس" id="steps-title">
          أربع خطوات تُدخل اللغة إلى أذنك وعينك، وخطوتان تُخرجها على لسانك. هكذا تنتقل الكلمة من «أفهمها» إلى «أقولها».
        </SectionHead>
        <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {METHOD.map((m, i) => (
            <li key={m.id} className="card relative p-5">
              <div className="flex items-center gap-3">
                <span className={`grid h-11 w-11 place-items-center rounded-xl ${i < 4 ? "bg-surface-2 text-ink" : "bg-accent text-accent-ink"}`}>
                  <Icon name={STEP_ICONS[m.id]} />
                </span>
                <span className="en text-sm font-bold text-muted">0{i + 1}</span>
                <span className={`badge ms-auto ${i < 4 ? "" : "badge-accent"}`}>{i < 4 ? "مدخلات" : "إنتاج"}</span>
              </div>
              <h3 className="mt-4 text-lg font-bold">{m.title}</h3>
              <p className="mt-1 text-muted">{m.description}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-muted">
          الطريقة مبنية على أبحاث في اكتساب اللغة والذاكرة.{" "}
          <Link href="/method" className="font-semibold text-accent-strong underline-offset-4 hover:underline">
            اقرأ المنهج والمصادر
          </Link>
        </p>
      </section>

      {/* Levels */}
      <section aria-labelledby="levels-title">
        <SectionHead eyebrow="المستويات" title="ثمانية مستويات، ستة عشر كتابًا" id="levels-title">
          مبنية على الإطار الأوروبي المرجعي للغات (CEFR). كل مستوى كتابان، وكل كتاب عشرة دروس.
        </SectionHead>
        <ol className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
          {LEVELS.map((level, i) => (
            <li key={level}>
              <Link href={`/levels#${level}`} className="card group flex h-full flex-col p-4">
                <span className="flex items-center justify-between">
                  <span className="en font-display text-2xl font-bold">{level}</span>
                  <span className="en text-xs font-bold text-muted">{String(i + 1).padStart(2, "0")}</span>
                </span>
                <span className="mt-1 text-sm font-semibold">{LEVEL_NAMES[level]}</span>
                <span className="mt-2 text-sm text-muted">{LEVEL_NOTES[level]}</span>
                <span className="bar mt-auto pt-0" aria-hidden="true" style={{ marginTop: "1rem" }}>
                  <span style={{ width: `${((i + 1) / LEVELS.length) * 100}%` }} />
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      {/* Comparison */}
      <section aria-labelledby="compare-title">
        <SectionHead eyebrow="الفرق" title="ليست دورة كلمات وقواعد فقط" id="compare-title" />
        <div className="mt-10 overflow-hidden rounded-2xl border border-line">
          <table className="w-full text-start">
            <caption className="sr-only">مقارنة بين الطريقة التقليدية وطريقة اقرأ لتتكلم</caption>
            <thead>
              <tr className="bg-surface-2 text-sm">
                <th scope="col" className="w-1/2 px-4 py-3 text-start font-bold text-muted">
                  الطريقة التقليدية
                </th>
                <th scope="col" className="w-1/2 px-4 py-3 text-start font-bold text-accent-strong">
                  اقرأ لتتكلم
                </th>
              </tr>
            </thead>
            <tbody className="bg-surface">
              {COMPARISON.map((r) => (
                <tr key={r.now} className="border-t border-line align-top">
                  <td className="px-4 py-4 text-muted">
                    <span className="flex gap-2">
                      <Icon name="x" className="mt-1 h-4 w-4 shrink-0 text-danger" />
                      {r.old}
                    </span>
                  </td>
                  <td className="px-4 py-4 font-semibold">
                    <span className="flex gap-2">
                      <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-success" />
                      {r.now}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Features (bento) */}
      <section aria-labelledby="features-title">
        <SectionHead eyebrow="المزايا" title="كل ما تحتاجه لتتكلّم، في مكان واحد" id="features-title" />
        <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <li key={f.title} className={`card p-5 ${f.wide ? "lg:col-span-2" : ""}`}>
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent-soft text-accent-strong">
                <Icon name={f.icon} />
              </span>
              <h3 className="mt-4 font-bold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted">{f.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* AI conversation sample */}
      <section aria-labelledby="chat-title" className="navy-band grid gap-8 px-5 py-10 sm:px-10 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="text-sm font-semibold text-accent-strong">المحادثة الذكية</p>
          <h2 id="chat-title" className="mt-2 text-3xl font-bold sm:text-4xl">
            تكلّم، ثم اعرف كيف تقولها أفضل
          </h2>
          <p className="mt-4 text-muted">
            في آخر كل درس تحاور شريك دراسة ذكيًا عن موضوع الدرس. يسألك، ويستمع، ويصحّح بلطف دون أن يقطع الحوار، ويشجّعك على استخدام الكلمات الجديدة.
          </p>
          <Link href={startHref} className="btn btn-primary mt-6">
            جرّب أول درس
            <Icon name="next" />
          </Link>
        </div>
        <figure className="rounded-2xl border border-line bg-surface p-4">
          <figcaption className="mb-3 text-xs font-semibold text-muted">مثال توضيحي من درس في المستوى A2</figcaption>
          <div className="flex flex-col gap-3">
            <p className="en max-w-[85%] self-end rounded-2xl rounded-ss-sm bg-surface-2 px-4 py-2.5">What does your morning routine look like?</p>
            <p className="en max-w-[85%] self-start rounded-2xl rounded-se-sm bg-accent px-4 py-2.5 text-accent-ink">I wake up at six and I drink coffee before I goes to work.</p>
            <div className="max-w-[92%] self-start rounded-2xl border border-line px-4 py-3 text-sm">
              <p className="font-semibold">تصحيح صغير</p>
              <p className="mt-1">
                <span className="en text-danger line-through">I goes</span> ← <span className="en font-semibold text-success">I go</span>
              </p>
              <p className="mt-1 text-muted">مع I نستخدم الفعل بدون s. الـ s تأتي مع he و she و it فقط.</p>
            </div>
            <p className="en max-w-[85%] self-end rounded-2xl rounded-ss-sm bg-surface-2 px-4 py-2.5">Nice! Do you have breakfast too, or just coffee?</p>
          </div>
        </figure>
      </section>

      {/* Pricing */}
      <section aria-labelledby="pricing-title">
        <SectionHead eyebrow="الأسعار" title="ابدأ مجانًا، وادفع مرة واحدة عندما تريد المزيد" id="pricing-title" />
        <div className="mt-10 grid gap-3 md:grid-cols-3">
          <PlanCard title="مجاني" price="0" note="للأبد" items={["الدرس الأول من كل مستوى", "اختبار تحديد المستوى", "المراجعة والإنجازات"]} href={startHref} cta="ابدأ الآن" />
          <PlanCard
            title="مستوى واحد"
            price={formatSAR(priceHalalas("level-A2"))}
            note="كتابان · دفعة واحدة"
            items={["عشرون درسًا كاملًا", "اختبارا نهاية الكتابين", "الكتابان بنسخة للطباعة"]}
            href="/pricing"
            cta="اختر مستواك"
          />
          <PlanCard
            featured
            title="السلسلة كاملة"
            price={formatSAR(priceHalalas("series"))}
            note="16 كتابًا · دفعة واحدة"
            items={["كل الدروس من التمهيدي حتى C1", "كل اختبارات الكتب", "كل الكتب للطباعة"]}
            href="/pricing"
            cta="اشترِ السلسلة"
          />
        </div>
        <p className="mt-3 text-sm text-muted">الأسعار شاملة ضريبة القيمة المضافة. التفاصيل في صفحة الأسعار.</p>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq-title" className="grid gap-8 lg:grid-cols-[1fr_1.6fr]">
        <div>
          <SectionHead eyebrow="أسئلة شائعة" title="قبل أن تبدأ" id="faq-title" />
          <Link href="/faq" className="btn btn-secondary mt-6">
            كل الأسئلة
          </Link>
        </div>
        <FaqList items={FAQ_SHORT} />
      </section>

      {/* Final call */}
      <section className="hero-band px-5 py-12 text-center sm:px-10">
        <h2 className="text-3xl font-bold sm:text-4xl">الكلمة التي تقولها اليوم، تتذكّرها غدًا.</h2>
        <p className="mx-auto mt-3 max-w-xl text-muted">ابدأ بالدرس الأول الآن، أو اعرف مستواك أولًا.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={startHref} className="btn btn-primary btn-lg">
            ابدأ التعلّم مجانًا
          </Link>
          <Link href="/placement" className="btn btn-secondary btn-lg">
            حدّد مستواك
          </Link>
        </div>
      </section>
    </div>
  );
}

function SectionHead({ eyebrow, title, id, children }: { eyebrow: string; title: string; id: string; children?: React.ReactNode }) {
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-bold text-accent-strong">{eyebrow}</p>
      <h2 id={id} className="mt-2 text-3xl font-bold sm:text-4xl">
        {title}
      </h2>
      {children && <p className="mt-3 text-lg text-muted">{children}</p>}
    </div>
  );
}

function PlanCard({ title, price, note, items, href, cta, featured = false }: { title: string; price: string; note: string; items: string[]; href: string; cta: string; featured?: boolean }) {
  return (
    <div className={`card flex flex-col p-6 ${featured ? "glow" : ""}`}>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold">{title}</h3>
        {featured && <span className="badge badge-accent">الأوفر</span>}
      </div>
      <p className="mt-4">
        <span className="font-display text-3xl font-bold">{price === "0" ? "مجانًا" : price}</span>
      </p>
      <p className="text-sm text-muted">{note}</p>
      <ul className="mt-5 flex-1 space-y-2 text-sm">
        {items.map((it) => (
          <li key={it} className="flex gap-2">
            <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-success" />
            {it}
          </li>
        ))}
      </ul>
      <Link href={href} className={`btn mt-6 ${featured ? "btn-primary" : "btn-secondary"}`}>
        {cta}
      </Link>
    </div>
  );
}
