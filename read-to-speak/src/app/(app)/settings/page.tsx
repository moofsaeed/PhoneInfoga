import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { RateControl } from "@/components/lesson/RateControl";
import { DailyGoalPicker } from "@/components/settings/Settings";
import { ThemePicker } from "@/components/ThemeToggle";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "الإعدادات", robots: { index: false } };

function Row({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <section className="card grid gap-4 p-5 md:grid-cols-[16rem_1fr] md:items-center">
      <div>
        <h2 className="font-bold">{title}</h2>
        <p className="text-sm text-muted">{note}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="الإعدادات">تُحفظ هذه الاختيارات على هذا الجهاز.</PageHeader>
      <Row title="الهدف اليومي" note="عدد النقاط التي تريد جمعها كل يوم.">
        <DailyGoalPicker />
      </Row>
      <Row title="سرعة الصوت" note="سرعة قراءة النصوص الإنجليزية في الدروس.">
        <RateControl />
      </Row>
      <Row title="المظهر" note="فاتح أو داكن أو حسب إعداد جهازك.">
        <ThemePicker />
      </Row>
      {isSupabaseConfigured() && (
        <Row title="الحساب" note="البريد والاشتراك وتسجيل الخروج.">
          <Link href="/me" className="btn btn-secondary">
            حسابي
          </Link>
        </Row>
      )}
    </div>
  );
}
