"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { mergeStates, reconcileWithAccount, sameLesson } from "./merge";
import {
  LessonProgressSchema,
  STEP_IDS,
  STORAGE_KEY,
  parseProgressState,
  type LessonProgress,
  type ProgressState,
  type ProgressStorage,
} from "./store";

const SYNC_DELAY_MS = 1500;
const RETRY_DELAY_MS = 15_000;

export type AccountProgressStorage = ProgressStorage & {
  /** Resolves after the first merge with the account has finished (or failed). */
  ready: Promise<void>;
  /** Uploads pending changes now. */
  flush(): Promise<void>;
  /** True while some change on this device has not reached the account yet. */
  hasPending(): boolean;
  dispose(): void;
};

export function userCacheKey(userId: string): string {
  return `${STORAGE_KEY}:user:${userId}`;
}

/** Lessons changed or reset on this device that the account does not have yet. */
export function pendingKey(userId: string): string {
  return `${userCacheKey(userId)}:pending`;
}

type Pending = { dirty: string[]; removed: string[] };

function readPending(key: string): Pending | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<Pending>;
    const ids = (list: unknown) => (Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : []);
    return { dirty: ids(value.dirty), removed: ids(value.removed) };
  } catch {
    return null;
  }
}

function readLocal(key: string): ProgressState {
  try {
    const raw = window.localStorage.getItem(key);
    return parseProgressState(raw ? JSON.parse(raw) : null);
  } catch {
    return { version: 1, lessons: {} };
  }
}

function writeLocal(key: string, state: ProgressState) {
  try {
    window.localStorage.setItem(key, JSON.stringify(state));
  } catch {
    // Storage full or disabled: the account copy is still updated.
  }
}

/**
 * Progress for a signed-in learner. Reads and writes go to memory first, with a per-user
 * copy in localStorage so the page works offline and loads instantly. Each changed lesson is
 * upserted into `lesson_progress` (one row per lesson, `state` = LessonProgress) after a short
 * pause. On start, the account copy is taken as it is, except for lessons changed on this device
 * and not uploaded yet (kept in a pending list in localStorage) and any signed-out progress on this
 * device: those are merged in (see merge.ts). Once that is uploaded, the signed-out copy is cleared.
 */
export function createAccountProgressStorage(supabase: SupabaseClient, userId: string): AccountProgressStorage {
  const cacheKey = userCacheKey(userId);
  const pendKey = pendingKey(userId);
  const anonymous = readLocal(STORAGE_KEY);
  const cached = readLocal(cacheKey);
  const pending = readPending(pendKey);
  let memory = mergeStates(cached, anonymous);
  writeLocal(cacheKey, memory);

  /** What the server holds, as far as we know. */
  let synced: Record<string, LessonProgress> = {};
  let serverLoaded = false;
  // Only lessons changed here since the last upload are pushed to the account. Everything else
  // in the cache is just a copy of the account, so a lesson reset on another device is not
  // brought back from here. (A cache without a pending list predates it: upload it all once.)
  const dirty = new Set<string>([...(pending ? pending.dirty : Object.keys(cached.lessons)), ...Object.keys(anonymous.lessons)]);
  const removed = new Set<string>(pending?.removed ?? []);
  const listeners = new Set<() => void>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  let inflight: Promise<void> | null = null;
  let disposed = false;

  function persistPending() {
    try {
      if (dirty.size === 0 && removed.size === 0) window.localStorage.removeItem(pendKey);
      else window.localStorage.setItem(pendKey, JSON.stringify({ dirty: [...dirty], removed: [...removed] } satisfies Pending));
    } catch {
      /* ignore */
    }
  }
  persistPending();

  const notify = () => {
    for (const l of listeners) l();
  };

  function schedule(delay = SYNC_DELAY_MS) {
    if (disposed) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      void flush();
    }, delay);
  }

  async function upload(): Promise<boolean> {
    if (!serverLoaded) return false;
    const ids = [...dirty].filter((id) => memory.lessons[id]);
    const gone = [...removed];
    if (ids.length === 0 && gone.length === 0) return true;
    const sent = new Map(ids.map((id) => [id, memory.lessons[id]]));

    if (ids.length) {
      const now = new Date().toISOString();
      const rows = ids.map((id) => {
        const state = sent.get(id)!;
        const done = STEP_IDS.every((s) => state.steps[s]);
        return {
          user_id: userId,
          lesson_id: id,
          state,
          completed_at: done ? new Date(state.updatedAt || Date.now()).toISOString() : null,
          updated_at: now,
        };
      });
      const { error } = await supabase.from("lesson_progress").upsert(rows, { onConflict: "user_id,lesson_id" });
      if (error) {
        console.error(`[progress] sync failed: ${error.message}`);
        return false;
      }
      for (const [id, state] of sent) {
        synced[id] = state;
        // A newer change made while uploading stays dirty.
        if (memory.lessons[id] === state) dirty.delete(id);
      }
      persistPending();
    }
    if (gone.length) {
      const { error } = await supabase.from("lesson_progress").delete().eq("user_id", userId).in("lesson_id", gone);
      if (error) {
        console.error(`[progress] delete failed: ${error.message}`);
        return false;
      }
      for (const id of gone) {
        delete synced[id];
        if (!memory.lessons[id]) removed.delete(id);
      }
    }
    persistPending();
    return true;
  }

  function flush(): Promise<void> {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    const run = async () => {
      const ok = await upload();
      if (!ok && (dirty.size || removed.size)) schedule(RETRY_DELAY_MS);
    };
    inflight = (inflight ?? Promise.resolve()).then(run, run);
    return inflight;
  }

  async function loadFromServer() {
    const { data, error } = await supabase.from("lesson_progress").select("lesson_id, state").eq("user_id", userId);
    if (error || !data) {
      console.error(`[progress] could not load account progress: ${error?.message ?? "no data"}`);
      // Work from the local copy; try again later.
      setTimeout(() => {
        if (!disposed && !serverLoaded) void loadFromServer();
      }, RETRY_DELAY_MS);
      return;
    }
    const remote: ProgressState = { version: 1, lessons: {} };
    for (const row of data as { lesson_id: unknown; state: unknown }[]) {
      const parsed = LessonProgressSchema.safeParse(row.state);
      if (typeof row.lesson_id === "string" && parsed.success) remote.lessons[row.lesson_id] = parsed.data;
    }
    synced = { ...remote.lessons };
    memory = reconcileWithAccount(remote, memory, dirty, removed);
    dirty.clear();
    for (const [id, lesson] of Object.entries(memory.lessons)) {
      if (!sameLesson(lesson, synced[id])) dirty.add(id);
    }
    for (const id of [...removed]) if (!synced[id]) removed.delete(id);
    persistPending();
    serverLoaded = true;
    writeLocal(cacheKey, memory);
    notify();
    await flush();
    // Signed-out progress is now part of the account: clear it so it is not merged twice.
    if (dirty.size === 0 && Object.keys(anonymous.lessons).length > 0) {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* ignore */
      }
    }
  }

  const onHide = () => {
    if (document.visibilityState === "hidden" && (dirty.size || removed.size)) void flush();
  };
  const onStorage = (e: StorageEvent) => {
    // Another tab of this account saved: its copy is the latest. It uploads its own changes.
    if (e.key !== cacheKey) return;
    memory = readLocal(cacheKey);
    notify();
  };
  window.addEventListener("visibilitychange", onHide);
  window.addEventListener("pagehide", onHide);

  const ready = loadFromServer();

  return {
    ready,
    flush,
    hasPending: () => dirty.size > 0 || removed.size > 0,
    load: () => memory,
    save(next) {
      for (const [id, lesson] of Object.entries(next.lessons)) {
        if (memory.lessons[id] !== lesson) {
          dirty.add(id);
          removed.delete(id);
        }
      }
      for (const id of Object.keys(memory.lessons)) {
        if (!next.lessons[id]) {
          dirty.delete(id);
          removed.add(id);
        }
      }
      memory = next;
      writeLocal(cacheKey, memory);
      persistPending();
      schedule();
    },
    subscribe(onExternalChange) {
      listeners.add(onExternalChange);
      if (listeners.size === 1) window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(onExternalChange);
        if (listeners.size === 0) window.removeEventListener("storage", onStorage);
      };
    },
    dispose() {
      disposed = true;
      if (timer) clearTimeout(timer);
      window.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener("storage", onStorage);
      listeners.clear();
    },
  };
}
