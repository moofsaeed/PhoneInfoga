import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Inter, Plus_Jakarta_Sans } from "next/font/google";
import { ProgressSync } from "@/components/account/ProgressSync";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const arabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-arabic",
  display: "swap",
});
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-jakarta", display: "swap" });

const DESCRIPTION =
  "منصة لتعلّم التحدّث بالإنجليزية للبالغين الناطقين بالعربية، من المستوى التمهيدي إلى C1: قراءة واستماع وترديد ومحادثة، وكل كلمة جديدة تقولها بصوتك في الجلسة نفسها.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "اقرأ لتتكلم | Read to Speak", template: "%s | اقرأ لتتكلم" },
  description: DESCRIPTION,
  applicationName: "اقرأ لتتكلم",
  openGraph: {
    type: "website",
    locale: "ar_SA",
    siteName: "اقرأ لتتكلم | Read to Speak",
    title: "اقرأ لتتكلم | Read to Speak",
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f8fc" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1120" },
  ],
};

// Applies a saved theme before first paint (see the Next.js "preventing flash" guide).
const themeScript = `(function(){try{var t=localStorage.getItem("iqra-theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

/** The document. The public site and the learner app each add their own shell: app/(site) and app/(app). */
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" className={`${arabic.variable} ${inter.variable} ${jakarta.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:right-2 focus:z-50 btn btn-primary">
          تخطَّ إلى المحتوى
        </a>
        {children}
        {isSupabaseConfigured() && <ProgressSync />}
      </body>
    </html>
  );
}
