import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex min-h-[80vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <Logo href="/" />
      <p className="en mt-10 font-display text-6xl font-bold text-accent-strong">404</p>
      <h1 className="mt-3 text-3xl font-bold">الصفحة غير موجودة</h1>
      <p className="mt-3 text-muted">ربما نُقل هذا الرابط أو لم يُنشر الدرس بعد.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href="/" className="btn btn-primary">
          الصفحة الرئيسية
        </Link>
        <Link href="/lessons" className="btn btn-secondary">
          الدروس
        </Link>
      </div>
    </main>
  );
}
