import { Suspense } from "react";
import { AppNav, AppNavFallback } from "@/components/nav/AppNav";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/** The learner's app: a sidebar on large screens, a top bar and bottom tabs on phones. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const accounts = isSupabaseConfigured();
  return (
    <>
      <Suspense fallback={<AppNavFallback accounts={accounts} />}>
        <AppNav accounts={accounts} />
      </Suspense>
      <div className="lg:ps-64 print:ps-0">
        <main id="main" className="mx-auto max-w-5xl px-4 pb-28 pt-5 sm:px-6 lg:pb-12 lg:pt-8 print:p-0">
          {children}
        </main>
      </div>
    </>
  );
}
