import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Icon, type IconName } from "@/components/ui/Icon";
import { whatsappNumber } from "@/lib/payments/manual";

export const metadata: Metadata = { title: "المساعدة", description: "حلول سريعة لمشكلات الصوت والميكروفون وتسجيل الدخول والتقدّم في اقرأ لتتكلم." };

const TOPICS: { icon: IconName; title: string; steps: string[] }[] = [
  {
    icon: "volume",
    title: "لا أسمع الصوت",
    steps: [
      "افتح الموقع في Safari (آيفون) أو Chrome (أندرويد والكمبيوتر)، لا من داخل واتساب أو إنستغرام.",
      "ارفع صوت الجهاز، وعلى الآيفون أغلق وضع الصامت من الزر الجانبي.",
      "أعد تحميل الصفحة، ثم اضغط زر التشغيل مرة أخرى.",
      "إذا بقي الصوت غائبًا، اقرأ النص بصوت عالٍ: لن يتوقف تقدّمك.",
    ],
  },
  {
    icon: "mic",
    title: "الميكروفون لا يعمل",
    steps: [
      "عندما يسألك المتصفح «السماح باستخدام الميكروفون؟» اختر «سماح».",
      "على الآيفون: الإعدادات ← Safari ← الميكروفون ← اسمح.",
      "أغلق أي تطبيق آخر يستخدم الميكروفون (مكالمة أو تسجيل).",
      "إذا لم يدعم متصفحك التعرّف على الكلام، اكتب إجابتك في المربع بدلًا من قولها.",
    ],
  },
  {
    icon: "user",
    title: "تسجيل الدخول",
    steps: [
      "اكتب بريدك الإلكتروني في صفحة الدخول، وسيصلك رمز من ٦ أرقام ورابط.",
      "اكتب الرمز في الصفحة نفسها، أو اضغط الرابط من البريد على الجهاز نفسه.",
      "إذا لم تجد الرسالة، افتح مجلد الرسائل غير المرغوب فيها (Spam).",
    ],
  },
  {
    icon: "refresh",
    title: "اختفى تقدّمي",
    steps: [
      "التقدّم يُحفظ على المتصفح نفسه. إذا فتحت الموقع من متصفح أو جهاز آخر فلن يظهر إلا بعد تسجيل الدخول.",
      "سجّل دخولك بالبريد نفسه على كل أجهزتك ليظهر تقدّمك في كل مكان.",
      "التصفّح الخاص (Private) لا يحفظ التقدّم بعد إغلاق النافذة.",
    ],
  },
];

export default function HelpPage() {
  const number = whatsappNumber();
  return (
    <div className="space-y-10">
      <PageHeader eyebrow="الدعم" title="المساعدة">
        حلول سريعة لأكثر المشكلات شيوعًا.
      </PageHeader>
      <ul className="grid gap-4 md:grid-cols-2">
        {TOPICS.map((t) => (
          <li key={t.title} className="card p-5">
            <h2 className="flex items-center gap-3 text-lg font-bold">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent-soft text-accent-strong">
                <Icon name={t.icon} />
              </span>
              {t.title}
            </h2>
            <ol className="mt-4 list-decimal space-y-2 ps-5 text-muted marker:font-bold marker:text-ink">
              {t.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </li>
        ))}
      </ul>
      <section className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h2 className="text-lg font-bold">ما زلت تحتاج مساعدة؟</h2>
          <p className="text-muted">راجع الأسئلة الشائعة{number ? "، أو راسلنا عبر واتساب" : ""}.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/faq" className="btn btn-secondary">
            الأسئلة الشائعة
          </Link>
          {number && (
            <a href={`https://wa.me/${number}`} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
              <Icon name="chat" />
              واتساب
            </a>
          )}
        </div>
      </section>
    </div>
  );
}
