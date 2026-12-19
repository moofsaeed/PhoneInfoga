"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  EMPTY_LESSON,
  MAX_SAVED_CHAT,
  SQUARES_PER_WORD,
  getServerSnapshot,
  getSnapshot,
  resetLesson,
  subscribe,
  updateLesson,
  type ChatMessage,
  type LessonProgress,
  type ProgressState,
  type StepId,
} from "@/lib/progress/store";
import { DAILY_GOALS, DEFAULT_DAILY_GOAL, computeStats, dayKey, reviewWord, type PracticeStats } from "@/lib/progress/practice";

export function useProgressState(): ProgressState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useLessonProgress(lessonId: string) {
  const all = useProgressState();
  const progress: LessonProgress = all.lessons[lessonId] ?? EMPTY_LESSON;

  const update = useCallback((fn: (p: LessonProgress) => LessonProgress) => updateLesson(lessonId, fn), [lessonId]);

  const actions = useMemo(
    () => ({
      setStepDone: (step: StepId, done: boolean) => update((p) => ({ ...p, steps: { ...p.steps, [step]: done } })),
      setCurrentStep: (index: number) => update((p) => ({ ...p, currentStep: index })),
      /** Add automatic uses (from speech or chat), capped at 5 squares per word. */
      addWordUses: (uses: Record<string, number>) =>
        update((p) => {
          const wordUses = { ...p.wordUses };
          for (const [w, n] of Object.entries(uses)) {
            if (n > 0) wordUses[w] = Math.min(SQUARES_PER_WORD, (wordUses[w] ?? 0) + n);
          }
          return { ...p, wordUses };
        }),
      /** Manual tap on square `index` (0-based): fill up to it, or clear it if it was the last filled one. */
      tapWordSquare: (word: string, index: number) =>
        update((p) => {
          const current = p.wordUses[word] ?? 0;
          const next = current === index + 1 ? index : index + 1;
          return { ...p, wordUses: { ...p.wordUses, [word]: Math.max(0, Math.min(SQUARES_PER_WORD, next)) } };
        }),
      toggleShadow: (index: number) =>
        update((p) => ({
          ...p,
          shadowDone: p.shadowDone.includes(index) ? p.shadowDone.filter((i) => i !== index) : [...p.shadowDone, index],
        })),
      setQuizAnswer: (index: number, answer: string) =>
        update((p) => ({ ...p, quizAnswers: { ...p.quizAnswers, [String(index)]: answer } })),
      setChat: (chat: ChatMessage[]) => update((p) => ({ ...p, chat: chat.slice(-MAX_SAVED_CHAT) })),
      reset: () => resetLesson(lessonId),
    }),
    [lessonId, update],
  );

  return { progress, ...actions };
}

const noopSubscribe = () => () => {};

/** False during server render and hydration, true afterwards. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/** Points, streak, badges and due reviews, recomputed when progress changes. */
export function usePracticeStats(): PracticeStats {
  const state = useProgressState();
  // On the server (and while hydrating) there is no progress and no clock: use a fixed day.
  const today = useSyncExternalStore(noopSubscribe, dayKey, () => "1970-01-01");
  return useMemo(() => computeStats(state, today), [state, today]);
}

/** Records one review of a word (remembered or not) and reschedules it. */
export function recordReview(lessonId: string, word: string, remembered: boolean): void {
  updateLesson(lessonId, (p) => {
    const entry = p.wordReview[word] ?? (p.wordUses[word] ? { box: 0, due: dayKey(), reps: 0, lapses: 0 } : null);
    if (!entry) return p;
    return { ...p, wordReview: { ...p.wordReview, [word]: reviewWord(entry, remembered, dayKey()) } };
  });
}

// The daily goal is a preference of this device (the learner picks it), kept in localStorage.
const GOAL_KEY = "iqra-daily-goal";
const goalListeners = new Set<() => void>();

function readGoal(): number {
  try {
    const n = Number(window.localStorage.getItem(GOAL_KEY));
    return (DAILY_GOALS as readonly number[]).includes(n) ? n : DEFAULT_DAILY_GOAL;
  } catch {
    return DEFAULT_DAILY_GOAL;
  }
}

export function useDailyGoal(): [number, (n: number) => void] {
  const goal = useSyncExternalStore(
    (l) => {
      goalListeners.add(l);
      return () => goalListeners.delete(l);
    },
    readGoal,
    () => DEFAULT_DAILY_GOAL,
  );
  const setGoal = useCallback((n: number) => {
    try {
      window.localStorage.setItem(GOAL_KEY, String(n));
    } catch {
      /* private mode: the choice lasts for this visit only */
    }
    for (const l of goalListeners) l();
  }, []);
  return [goal, setGoal];
}
