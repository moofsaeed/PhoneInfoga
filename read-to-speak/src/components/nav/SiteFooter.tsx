import Link from "next/link";
import { LogoMark } from "@/components/brand/Logo";

const COLUMNS = [
  {
    title: "المنصة",
    links: [
      { href: "/method", label: "طريقة التعلّم" },
      { href: "/levels", label: "المستويات الثمانية" },
      { href: "/free", label: "الدروس المجانية" },
      { href: "/placement", label: "اختبار تحديد المستوى" },
      { href: "/pricing", label: "الأسعار" },
    ],
  },
  {
    title: "التعلّم",
    links: [
      { href: "/dashboard", label: "لوحة التحكم" },
      { href: "/lessons", label: "الدروس" },
      { href: "/review", label: "مراجعة الكلمات" },
      { href: "/tests", label: "اختباراتي" },
    ],
  },
  {
    title: "الدعم",
    links: [
      { href: "/faq", label: "الأسئلة الشائعة" },
      { href: "/help", label: "المساعدة" },
      { href: "/method#sources", label: "المصادر العلمية" },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="print:hidden mt-16 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <p className="flex items-center gap-2 font-display text-lg font-bold">
            <LogoMark />
            اقرأ لتتكلم
          </p>
          <p className="mt-3 max-w-xs text-sm text-muted">رحلتك إلى الطلاقة: اقرأ، استمع، ردّد، ثم تكلّم بالكلمات الجديدة في الجلسة نفسها.</p>
          <p className="en mt-2 text-sm font-semibold text-muted">Read to Speak — Your Journey to Fluency</p>
        </div>
        {COLUMNS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="text-sm font-bold">{c.title}</h2>
            <ul className="mt-2">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex min-h-11 items-center text-sm text-muted hover:text-ink">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-6xl px-4 py-4 text-xs text-muted">© اقرأ لتتكلم. المحتوى التعليمي مبني على الإطار الأوروبي المرجعي للغات (CEFR).</p>
      </div>
    </footer>
  );
}
