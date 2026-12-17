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
