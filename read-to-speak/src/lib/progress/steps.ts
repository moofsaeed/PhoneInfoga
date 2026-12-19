/** The six steps of a lesson, in order. Kept apart so modules that store.ts imports can use them. */
export const STEP_IDS = ["listen", "shadow", "read", "words", "speak", "chat"] as const;
export type StepId = (typeof STEP_IDS)[number];
