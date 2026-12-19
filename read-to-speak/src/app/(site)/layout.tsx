import { Suspense } from "react";
import { SiteFooter } from "@/components/nav/SiteFooter";
import { SiteHeader, SiteHeaderFallback } from "@/components/nav/SiteHeader";
import { getAllLessons } from "@/lib/lessons";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/** The public website: header with the main links, then the page, then the footer. */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const props = { accounts: isSupabaseConfigured(), firstLessonId: (await getAllLessons())[0]?.id ?? null };
  return (
    <>
      <Suspense fallback={<SiteHeaderFallback {...props} />}>
        <SiteHeader {...props} />
      </Suspense>
      <main id="main" className="mx-auto max-w-6xl px-4 pb-6 pt-6 print:p-0">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
