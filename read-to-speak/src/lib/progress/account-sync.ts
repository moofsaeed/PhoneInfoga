"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { localStorageAdapter, setProgressStorage } from "./store";
import { createAccountProgressStorage, pendingKey, userCacheKey, type AccountProgressStorage } from "./supabase-storage";

/** Switches the progress store between this device (signed out) and the account (signed in). */
let active: { userId: string; storage: AccountProgressStorage } | null = null;

export function activateAccountProgress(supabase: SupabaseClient, userId: string): Promise<void> {
  if (active?.userId === userId) return active.storage.ready;
  active?.storage.dispose();
  const storage = createAccountProgressStorage(supabase, userId);
  active = { userId, storage };
  setProgressStorage(storage);
  return storage.ready.then(() => {
    // Re-register so every reader, subscribed or not, sees the merged account copy.
    if (active?.storage === storage) setProgressStorage(storage);
  });
}

/** Uploads anything still waiting (call before signing out). Resolves true when nothing is left. */
export async function flushAccountProgress(): Promise<boolean> {
  if (!active) return true;
  await active.storage.flush();
  return !active.storage.hasPending();
}

/**
 * Back to device-only progress. The account's cached copy is removed from this device, unless
 * some change could not be uploaded: then it stays, and is uploaded at the next sign-in.
 */
export function deactivateAccountProgress(): void {
  if (!active) return;
  const { userId, storage } = active;
  const keep = storage.hasPending();
  storage.dispose();
  active = null;
  if (!keep) {
    try {
      window.localStorage.removeItem(userCacheKey(userId));
      window.localStorage.removeItem(pendingKey(userId));
    } catch {
      /* ignore */
    }
  }
  setProgressStorage(localStorageAdapter);
}
