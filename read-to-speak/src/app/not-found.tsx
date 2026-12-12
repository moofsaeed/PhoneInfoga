import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <h1 className="text-3xl font-bold">الصفحة غير موجودة</h1>
      <p className="mt-3 text-muted">ربما نُقل هذا الدرس أو لم يُنشر بعد.</p>
      <Link href="/" className="btn btn-primary mt-6">
        العودة إلى الصفحة الرئيسية
      </Link>
    </div>
  );
}
