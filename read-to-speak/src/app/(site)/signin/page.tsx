import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignInForm } from "@/components/account/SignInForm";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "تسجيل الدخول",
  description: "سجّل الدخول لتحفظ تقدّمك على كل أجهزتك وتفتح كل الدروس.",
};

export default function SignInPage() {
  return (
    <div className="mx-auto max-w-md space-y-6 pt-4">
      <div>
        <h1 className="text-3xl font-bold">تسجيل الدخول</h1>
        <p className="mt-2 text-muted">
          سجّل الدخول ليُحفظ تقدّمك على كل أجهزتك. ما أنجزته على هذا الجهاز يُنقل إلى حسابك تلقائيًا.
        </p>
      </div>
      {isSupabaseConfigured() ? (
        <Suspense fallback={<div className="card h-64 animate-pulse" aria-hidden="true" />}>
          <SignInForm />
        </Suspense>
      ) : (
        <div className="card p-5">
          <p>الحسابات غير مفعّلة على هذا الخادم. كل الدروس مفتوحة، وتقدّمك محفوظ على هذا الجهاز.</p>
          <Link href="/" className="btn btn-secondary mt-4">
            العودة إلى الدروس
          </Link>
        </div>
      )}
    </div>
  );
}
