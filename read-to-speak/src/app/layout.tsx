import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Inter, Space_Grotesk } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { AccountLink } from "@/components/account/AccountLink";
import { ProgressSync } from "@/components/account/ProgressSync";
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
  description: "دورة منظّمة للتحدّث بالإنجليزية للبالغين الناطقين بالعربية، من المستوى A2 إلى C1. كل كلمة جديدة تتعلّمها تستخدمها في الكلام في الجلسة نفسها.",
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
        <header className="print:hidden sticky top-0 z-30 border-b border-line bg-ground/90 backdrop-blur supports-[backdrop-filter]:bg-ground/75">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2">
            <Link href="/" className="flex min-h-11 items-center gap-2 rounded-lg font-display text-lg font-bold">
              <span aria-hidden="true" className="inline-block h-3 w-3 rounded-full bg-accent" />
              اقرأ لتتكلم
              <span className="en hidden text-sm font-medium text-muted sm:inline">Read to Speak</span>
            </Link>
            <nav aria-label="روابط الموقع" className="flex items-center gap-1">
              <Link href="/pricing" className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium hover:bg-surface-2">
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
        <footer className="print:hidden border-t border-line py-6 text-center text-sm text-muted">
          اقرأ لتتكلم: اللي تتعلمه اليوم، تتكلم فيه اليوم.
        </footer>
      </body>
    </html>
  );
}
