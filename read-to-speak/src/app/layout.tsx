import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Inter, Space_Grotesk } from "next/font/google";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Suspense } from "react";
import { AccountLink } from "@/components/account/AccountLink";
import { ProgressSync } from "@/components/account/ProgressSync";
import { BottomTabs, BottomTabsFallback, HeaderTabs, HeaderTabsFallback } from "@/components/nav/SiteNav";
import { ThemeToggle } from "@/components/ThemeToggle";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import "./globals.css";

const arabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-arabic",
  display: "swap",
});
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const space = Space_Grotesk({ subsets: ["latin"], variable: "--font-space", display: "swap" });

export const metadata: Metadata = {
  title: { default: "اقرأ لتتكلم | Read to Speak", template: "%s | اقرأ لتتكلم" },
  description: "دورة منظّمة للتحدّث بالإنجليزية للبالغين الناطقين بالعربية، من المستوى التمهيدي إلى C1. كل كلمة جديدة تتعلّمها تستخدمها في الكلام في الجلسة نفسها.",
  applicationName: "اقرأ لتتكلم",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#dff1f7" },
    { media: "(prefers-color-scheme: dark)", color: "#04161e" },
  ],
};

// Applies a saved theme before first paint (see the Next.js "preventing flash" guide).
const themeScript = `(function(){try{var t=localStorage.getItem("iqra-theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const accounts = isSupabaseConfigured();
  return (
    <html lang="ar" dir="rtl" className={`${arabic.variable} ${inter.variable} ${space.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:right-2 focus:z-50 btn btn-primary">
          تخطَّ إلى المحتوى
        </a>
        <header className="print:hidden sticky top-0 z-30 border-b border-line bg-ground/85 backdrop-blur supports-[backdrop-filter]:bg-ground/70">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2">
            <Link href="/" className="flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg font-display text-lg font-bold">
              <span aria-hidden="true" className="logo-mark" />
              اقرأ لتتكلم
              <span className="en hidden text-sm font-medium text-muted lg:inline">Read to Speak</span>
            </Link>
            <nav aria-label="روابط الموقع" className="flex items-center gap-1">
              <Suspense fallback={<HeaderTabsFallback />}>
                <HeaderTabs />
              </Suspense>
              <Link
                href="/placement"
                title="اختبار تحديد المستوى (اختياري)"
                className="flex min-h-11 min-w-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-sm font-semibold hover:bg-surface-2"
              >
                <Icon name="target" className="h-5 w-5 text-accent" />
                <span className="sr-only lg:not-sr-only">حدّد مستواك</span>
              </Link>
              <Link href="/pricing" className="flex min-h-11 items-center whitespace-nowrap rounded-xl px-2 text-sm font-medium hover:bg-surface-2 sm:px-3">
                الأسعار
              </Link>
              {accounts && (
                <Suspense fallback={<span className="inline-block h-11 w-11" aria-hidden="true" />}>
                  <AccountLink />
                </Suspense>
              )}
              <ThemeToggle />
            </nav>
          </div>
        </header>
        <main id="main" className="mx-auto max-w-6xl px-4 pb-16 pt-6 print:p-0">
          {children}
        </main>
        {accounts && <ProgressSync />}
        <footer className="print:hidden border-t border-line pb-24 pt-6 text-center text-sm text-muted md:pb-6">
          <p>اقرأ لتتكلم: اللي تتعلمه اليوم، تتكلم فيه اليوم.</p>
          <p className="mt-2 flex flex-wrap justify-center gap-x-4">
            <Link href="/method" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
              المنهج العلمي
            </Link>
            <Link href="/placement" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
              اختبار تحديد المستوى
            </Link>
            <Link href="/pricing" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
              الأسعار
            </Link>
          </p>
        </footer>
        <Suspense fallback={<BottomTabsFallback />}>
          <BottomTabs />
        </Suspense>
      </body>
    </html>
  );
}
