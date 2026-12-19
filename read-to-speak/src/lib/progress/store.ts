import { z } from "zod";
import { applyPractice, dayKey } from "./practice";
import { STEP_IDS } from "./steps";

/**
 * Learner progress lives behind a tiny storage adapter. Signed out, it is localStorage.
 * Signed in, `src/lib/progress/supabase-storage.ts` takes over through `setProgressStorage`
 * (see `src/components/account/ProgressSync.tsx`). Components never touch storage directly:
 * they use the hooks in `src/hooks/use-progress.ts`.
 */

export { STEP_IDS, type StepId } from "./steps";

export const SQUARES_PER_WORD = 5;
export const MAX_SAVED_CHAT = 40;

const ChatMessageSchema = z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) });
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

export const LessonProgressSchema = z.object({
  steps: z.partialRecord(z.enum(STEP_IDS), z.boolean()).catch({}),
  currentStep: z.number().int().min(0).max(STEP_IDS.length - 1).catch(0),
  wordUses: z.record(z.string(), z.number().int().min(0).max(SQUARES_PER_WORD)).catch({}),
  shadowDone: z.array(z.number().int().min(0)).catch([]),
  quizAnswers: z.record(z.string(), z.string()).catch({}),
  chat: z.array(ChatMessageSchema).max(MAX_SAVED_CHAT).catch([]),
  /** Spaced review of words used in speech (see practice.ts). */
  wordReview: z
    .record(
      z.string(),
      z.object({
        box: z.number().int().min(0).max(10),
        due: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        reps: z.number().int().min(0),
        lapses: z.number().int().min(0),
      }),
    )
    .catch({}),
  /** Points earned in this lesson per local day (YYYY-MM-DD): daily goal and streak. */
  dayXp: z.record(z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.number().int().min(0)).catch({}),
  updatedAt: z.number().catch(0),
});
export type LessonProgress = z.infer<typeof LessonProgressSchema>;

const ProgressStateSchema = z.object({
  version: z.literal(1),
  lessons: z.record(z.string(), LessonProgressSchema),
});
export type ProgressState = z.infer<typeof ProgressStateSchema>;

export const EMPTY_LESSON: LessonProgress = Object.freeze({
  steps: {},
  currentStep: 0,
  wordUses: {},
  shadowDone: [],
  quizAnswers: {},
  chat: [],
  wordReview: {},
  dayXp: {},
  updatedAt: 0,
}) as LessonProgress;

const EMPTY_STATE: ProgressState = Object.freeze({ version: 1, lessons: {} }) as ProgressState;

export interface ProgressStorage {
  load(): unknown;
  save(state: ProgressState): void;
  /** Optional: notify when data changed elsewhere (another tab, a remote sync). */
  subscribe?(onExternalChange: () => void): () => void;
}

/** localStorage key of the signed-out (anonymous) progress. */
export const STORAGE_KEY = "iqra-progress-v1";

export const localStorageAdapter: ProgressStorage = {
  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  save(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full or disabled (private mode): progress stays in memory for this visit.
    }
  },
  subscribe(onExternalChange) {
    const handler = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) onExternalChange();
    };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  },
};

let storage: ProgressStorage = localStorageAdapter;
let state: ProgressState | null = null;
const listeners = new Set<() => void>();
let unsubscribeStorage: (() => void) | null = null;

export function parseProgressState(raw: unknown): ProgressState {
  const parsed = ProgressStateSchema.safeParse(raw);
  return parsed.success ? parsed.data : { version: 1, lessons: {} };
}

function ensureLoaded(): ProgressState {
  if (state === null) state = parseProgressState(storage.load());
  return state;
}

function emit() {
  for (const l of listeners) l();
}

export function setProgressStorage(next: ProgressStorage): void {
  unsubscribeStorage?.();
  storage = next;
  state = null;
  if (listeners.size) unsubscribeStorage = storage.subscribe?.(reloadFromStorage) ?? null;
  emit();
}

function reloadFromStorage() {
  state = parseProgressState(storage.load());
  emit();
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) unsubscribeStorage = storage.subscribe?.(reloadFromStorage) ?? null;
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      unsubscribeStorage?.();
      unsubscribeStorage = null;
    }
  };
}

export function getSnapshot(): ProgressState {
  return ensureLoaded();
}

export function getServerSnapshot(): ProgressState {
  return EMPTY_STATE;
}

export function updateLesson(lessonId: string, fn: (prev: LessonProgress) => LessonProgress): void {
  const current = ensureLoaded();
  const prev = current.lessons[lessonId] ?? EMPTY_LESSON;
  const next = { ...applyPractice(prev, fn(prev), dayKey()), updatedAt: Date.now() };
  state = { ...current, lessons: { ...current.lessons, [lessonId]: next } };
  storage.save(state);
  emit();
}

/**
 * Starts a lesson again. Word reviews and points history stay: they are what the learner has
 * already earned, and the streak and review schedule depend on them.
 */
export function resetLesson(lessonId: string): void {
  const current = ensureLoaded();
  const lessons = { ...current.lessons };
  const prev = lessons[lessonId];
  if (prev && (Object.keys(prev.wordReview).length || Object.keys(prev.dayXp).length)) {
    lessons[lessonId] = { ...EMPTY_LESSON, wordReview: prev.wordReview, dayXp: prev.dayXp, updatedAt: Date.now() };
  } else {
    delete lessons[lessonId];
  }
  state = { ...current, lessons };
  storage.save(state);
  emit();
}

export function lessonStats(p: LessonProgress, wordCount: number) {
  const stepsDone = STEP_IDS.filter((s) => p.steps[s]).length;
  const squares = Object.values(p.wordUses).reduce((a, n) => a + Math.min(n, SQUARES_PER_WORD), 0);
  return {
    stepsDone,
    allStepsDone: stepsDone === STEP_IDS.length,
    squares,
    totalSquares: wordCount * SQUARES_PER_WORD,
    started: stepsDone > 0 || squares > 0 || p.currentStep > 0 || p.shadowDone.length > 0 || Object.keys(p.quizAnswers).length > 0,
  };
}
