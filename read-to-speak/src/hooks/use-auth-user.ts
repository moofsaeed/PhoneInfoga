"use client";

import { useEffect, useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type AuthUser = { id: string; email: string | null };

/**
 * The signed-in user as this browser sees it (from the session cookie), for UI only.
 * `undefined` while loading, `null` when signed out. The server checks access on its own.
 */
export function useAuthUser(): AuthUser | null | undefined {
  const [user, setUser] = useState<AuthUser | null | undefined>(() => (isSupabaseConfigured() ? undefined : null));
  useEffect(() => {
    const supabase = getBrowserSupabase();
    if (!supabase) return;
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (alive) setUser(data.session ? { id: data.session.user.id, email: data.session.user.email ?? null } : null);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (alive) setUser(session ? { id: session.user.id, email: session.user.email ?? null } : null);
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, []);
  return user;
}
