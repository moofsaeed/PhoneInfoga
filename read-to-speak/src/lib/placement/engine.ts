/**
 * The adaptive placement test (pure functions, no browser APIs).
 *
 * The test moves through the levels in short blocks of BLOCK_SIZE questions:
 * - It starts at the level the learner chose in the self-assessment.
 * - If the learner passes a block (PASS_RATIO, 4 of 5), the next block is one level up, until a
 *   block is failed. The failed level is the one to study: it is the first level not yet mastered.
 * - If the learner fails the first block, the next block is one level down, until a block is
 *   passed. The level just above the passed one is the one to study.
 * - Passing C1 recommends C1 (with `mastered`); failing Pre-A1 recommends Pre-A1.
 *
 * So most learners answer 2-4 blocks (10-20 questions), and nobody answers more than 8 blocks.
 */
import { LEVELS, type Level } from "../lesson-schema";
import { BANK, type PlacementItem } from "./bank";

export const BLOCK_SIZE = 5;
export const PASS_RATIO = 0.8;

export interface BlockResult {
  level: Level;
  correct: number;
  total: number;
}

export type Step = { done: false; level: Level } | { done: true; level: Level; mastered: boolean };

export function passed(r: BlockResult): boolean {
  return r.total > 0 && r.correct >= Math.ceil(r.total * PASS_RATIO - 1e-9);
}

/** What comes after the blocks answered so far: the next level to test, or the result. */
export function nextStep(start: Level, results: readonly BlockResult[]): Step {
  if (results.length === 0) return { done: false, level: start };
  const goingUp = passed(results[0]);
  const last = results[results.length - 1];
  const i = LEVELS.indexOf(last.level);
  if (goingUp) {
    if (!passed(last)) return { done: true, level: last.level, mastered: false };
    if (i === LEVELS.length - 1) return { done: true, level: last.level, mastered: true };
    return { done: false, level: LEVELS[i + 1] };
  }
  if (passed(last)) return { done: true, level: LEVELS[i + 1], mastered: false };
  if (i === 0) return { done: true, level: LEVELS[0], mastered: false };
  return { done: false, level: LEVELS[i - 1] };
}

export type Rng = () => number;

function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A question as shown: its options in a random order. */
export type ShownItem = PlacementItem & { shuffled: string[] };

/**
 * The questions of one block: one listening question (when the browser can speak) and written
 * questions for the rest, each drawn at random from the level's bank, with shuffled options.
 */
export function pickBlock(level: Level, opts: { canListen: boolean; rng?: Rng; bank?: readonly PlacementItem[] }): ShownItem[] {
  const rng = opts.rng ?? Math.random;
  const items = (opts.bank ?? BANK).filter((it) => it.level === level);
  const listening = shuffle(
    items.filter((it) => it.skill === "listening"),
    rng,
  );
  const written = shuffle(
    items.filter((it) => it.skill !== "listening"),
    rng,
  );
  const chosen = opts.canListen && listening.length ? [...written.slice(0, BLOCK_SIZE - 1), listening[0]] : written.slice(0, BLOCK_SIZE);
  return chosen.map((it) => ({ ...it, shuffled: shuffle(it.options, rng) }));
}

/**
 * A written question of the same level that is not already in the block: used when the learner
 * cannot hear a listening question. Null if the level has none left.
 */
export function replacementFor(item: PlacementItem, block: readonly PlacementItem[], rng: Rng = Math.random): ShownItem | null {
  const used = new Set(block.map((b) => b.id));
  const spare = BANK.filter((it) => it.level === item.level && it.skill !== "listening" && !used.has(it.id));
  if (!spare.length) return null;
  const pick = spare[Math.floor(rng() * spare.length)];
  return { ...pick, shuffled: shuffle(pick.options, rng) };
}

/* ---------------- the saved result ---------------- */

export interface PlacementResult {
  level: Level;
  mastered: boolean;
  /** ISO date of the test. */
  at: string;
  results: BlockResult[];
}

/** Reads a saved result, or null if it is missing or malformed. */
export function parseResult(raw: string | null): PlacementResult | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<PlacementResult>;
    if (!v || !LEVELS.includes(v.level as Level) || typeof v.at !== "string" || !Array.isArray(v.results)) return null;
    const results = v.results.filter(
      (r): r is BlockResult =>
        !!r && LEVELS.includes(r.level as Level) && Number.isInteger(r.correct) && Number.isInteger(r.total) && r.correct >= 0 && r.correct <= r.total,
    );
    return { level: v.level as Level, mastered: v.mastered === true, at: v.at, results };
  } catch {
    return null;
  }
}
