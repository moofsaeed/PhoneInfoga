"use client";

import { useHydrated, usePracticeStats } from "@/hooks/use-progress";

/** Shows the "today" dashboard to learners who have started, and the welcome hero to everyone else. */
export function HomeSwitch({ welcome, dashboard }: { welcome: React.ReactNode; dashboard: React.ReactNode }) {
  const hydrated = useHydrated();
  const { lessonsStarted, xp } = usePracticeStats();
  return hydrated && (lessonsStarted > 0 || xp > 0) ? dashboard : welcome;
}
