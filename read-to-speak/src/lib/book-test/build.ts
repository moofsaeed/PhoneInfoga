/**
 * End-of-book tests: an achievement test over the ten lessons of one book (pure functions).
 *
 * The test is built from the book's own lessons, so it measures what was taught:
 * - meaning: an English target word, choose its Arabic meaning (recognition);
 * - gap: a lesson's example sentence with the word blanked, choose the word (form and use in context);
 * - listen: hear the example sentence, choose the target word in it (spoken form);
 * - recall: see the Arabic meaning, type the English word (productive recall, the hardest);
 * - comprehension: a question about one of the book's passages.
 * Every lesson gets at least one question. A new random test is built for every attempt.
 * See content/book-tests.md for the design and its sources.
 */
import { LEVELS, type Level } from "../lesson-schema";
import { answerMatches, findForm, type WordLike } from "../words";

export type ItemKind = "meaning" | "gap" | "listen" | "recall" | "comprehension";

/** The order of the sections in a test. */
export const KINDS: readonly ItemKind[] = ["meaning", "gap", "listen", "recall", "comprehension"];

export const KIND_LABELS: Record<ItemKind, { title: string; instruction: string }> = {
  meaning: { title: "معاني الكلمات", instruction: "اختر المعنى الصحيح للكلمة." },
  gap: { title: "الكلمة في الجملة", instruction: "اختر الكلمة التي تكمل الجملة (قد تتغيّر صيغتها في الجملة)." },
  listen: { title: "الاستماع", instruction: "استمع إلى الجملة، ثم اختر الكلمة التي سمعتها." },
  recall: { title: "تذكّر الكلمة", instruction: "اكتب الكلمة الإنجليزية التي تعني:" },
  comprehension: { title: "فهم النصوص", instruction: "أجب عن السؤال من نصوص الكتاب." },
};

/** How many questions of each kind, out of 20. */
export const KIND_COUNTS: Record<ItemKind, number> = { meaning: 7, gap: 5, listen: 3, recall: 2, comprehension: 3 };

/** A score of at least this percent passes the book. */
export const PASS_PERCENT = 70;

export interface TestWord extends WordLike {
  meaningAr: string;
  example: string;
}

export interface TestLesson {
  id: string;
  order: number;
  titleAr: string;
  words: TestWord[];
  quiz: { question: string; options: string[]; answer: string }[];
}

export interface TestItem {
  id: string;
  kind: ItemKind;
  lessonId: string;
  /** English word, gapped sentence, Arabic meaning or question, depending on the kind. */
  prompt: string;
  /** For listening: the sentence the browser reads. Shown only after answering. */
  audio?: string;
  /** For listening: the gapped sentence, used when the learner cannot hear the audio. */
  fallbackPrompt?: string;
  /** Choices; none for recall (typed). */
  options?: string[];
  /** The correct choice; for recall, the base word. */
  answer: string;
  /** For recall: every accepted form. */
  accept?: WordLike;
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

type Entry = TestWord & { lessonId: string };

/** The words of the book, spread across lessons: one word from each lesson in turn. */
function interleave(lessons: readonly TestLesson[], rng: Rng): Entry[] {
  const queues = shuffle(lessons, rng).map((l) => shuffle(l.words, rng).map((w) => ({ ...w, lessonId: l.id })));
  const out: Entry[] = [];
  while (queues.some((q) => q.length)) {
    for (const q of queues) {
      const next = q.shift();
      if (next) out.push(next);
    }
  }
  return out;
}

function blank(example: string, w: WordLike): string | null {
  const hit = findForm(example, w);
  if (!hit) return null;
  return `${example.slice(0, hit.index)}_____${example.slice(hit.index + hit.length)}`;
}

function distractors<T>(pool: readonly T[], exclude: (x: T) => boolean, n: number, rng: Rng): T[] {
  return shuffle(
    pool.filter((x) => !exclude(x)),
    rng,
  ).slice(0, n);
}

/**
 * Builds one test. `canListen` is false when the browser cannot speak: listening questions are
 * replaced by gap questions.
 */
export function buildBookTest(lessons: readonly TestLesson[], opts: { canListen: boolean; rng?: Rng }): TestItem[] {
  const rng = opts.rng ?? Math.random;
  const words = interleave(lessons, rng);
  const counts = { ...KIND_COUNTS };
  if (!opts.canListen) {
    counts.gap += counts.listen;
    counts.listen = 0;
  }
  const used = new Set<Entry>();
  const items: TestItem[] = [];
  const allMeanings = [...new Set(words.map((w) => w.meaningAr))];
  const allWords = [...new Set(words.map((w) => w.word))];
  const take = (ok: (w: Entry) => boolean) => {
    const w = words.find((x) => !used.has(x) && ok(x));
    if (w) used.add(w);
    return w;
  };
  const wordChoices = (w: Entry) => shuffle([w.word, ...distractors(allWords, (x) => x.toLowerCase() === w.word.toLowerCase(), 3, rng)], rng);

  // Context questions first: they need an example sentence that contains the word.
  for (const kind of ["gap", "listen"] as const) {
    for (let i = 0; i < counts[kind]; i++) {
      const w = take((x) => blank(x.example, x) !== null);
      if (!w) break;
      items.push(
        kind === "gap"
          ? { id: `gap-${w.lessonId}-${w.word}`, kind, lessonId: w.lessonId, prompt: blank(w.example, w)!, options: wordChoices(w), answer: w.word }
          : {
              id: `listen-${w.lessonId}-${w.word}`,
              kind,
              lessonId: w.lessonId,
              prompt: w.example,
              audio: w.example,
              fallbackPrompt: blank(w.example, w)!,
              options: wordChoices(w),
              answer: w.word,
            },
      );
    }
  }
  for (let i = 0; i < counts.recall; i++) {
    const w = take(() => true);
    if (!w) break;
    items.push({ id: `recall-${w.lessonId}-${w.word}`, kind: "recall", lessonId: w.lessonId, prompt: w.meaningAr, answer: w.word, accept: { word: w.word, forms: w.forms } });
  }
  // Meaning fills up to the word-question total, so a short book still gets a full test.
  const wordTotal = counts.meaning + counts.gap + counts.listen + counts.recall;
  while (items.length < wordTotal) {
    const w = take(() => true);
    if (!w) break;
    items.push({
      id: `meaning-${w.lessonId}-${w.word}`,
      kind: "meaning",
      lessonId: w.lessonId,
      prompt: w.word,
      options: shuffle([w.meaningAr, ...distractors(allMeanings, (m) => m === w.meaningAr, 3, rng)], rng),
      answer: w.meaningAr,
    });
  }

  // Comprehension: from the lessons with the fewest questions so far, one question each.
  const perLesson = new Map(lessons.map((l) => [l.id, 0]));
  for (const it of items) perLesson.set(it.lessonId, (perLesson.get(it.lessonId) ?? 0) + 1);
  const byNeed = shuffle(
    lessons.filter((l) => l.quiz.length),
    rng,
  ).sort((a, b) => (perLesson.get(a.id) ?? 0) - (perLesson.get(b.id) ?? 0));
  for (const l of byNeed.slice(0, counts.comprehension)) {
    const q = l.quiz[Math.floor(rng() * l.quiz.length)];
    items.push({
      id: `comp-${l.id}-${q.question}`,
      kind: "comprehension",
      lessonId: l.id,
      prompt: q.question,
      options: shuffle(q.options, rng),
      answer: q.answer,
    });
  }

  return KINDS.flatMap((k) => items.filter((it) => it.kind === k));
}

/** The learner cannot hear audio: the remaining listening questions become written gap questions. */
export function withoutAudio(items: readonly TestItem[], from: number): TestItem[] {
  return items.map((it, i) =>
    i >= from && it.kind === "listen" && it.fallbackPrompt
      ? { id: it.id.replace(/^listen-/, "gap-"), kind: "gap", lessonId: it.lessonId, prompt: it.fallbackPrompt, options: it.options, answer: it.answer }
      : it,
  );
}

/* ---------------- scoring ---------------- */

export function isCorrect(item: TestItem, answer: string | null): boolean {
  if (answer === null || !answer.trim()) return false;
  if (item.kind === "recall") return answerMatches(answer, item.accept ?? { word: item.answer, forms: [] });
  return answer === item.answer;
}

export interface TestScore {
  correct: number;
  total: number;
  percent: number;
  passed: boolean;
  byKind: Partial<Record<ItemKind, { correct: number; total: number }>>;
  /** Lessons with at least one wrong answer, most mistakes first. */
  weakLessons: { lessonId: string; wrong: number }[];
}

export function scoreTest(items: readonly TestItem[], answers: readonly (string | null)[]): TestScore {
  const byKind: TestScore["byKind"] = {};
  const wrong = new Map<string, number>();
  let correct = 0;
  items.forEach((it, i) => {
    const ok = isCorrect(it, answers[i] ?? null);
    const k = (byKind[it.kind] ??= { correct: 0, total: 0 });
    k.total++;
    if (ok) {
      k.correct++;
      correct++;
    } else wrong.set(it.lessonId, (wrong.get(it.lessonId) ?? 0) + 1);
  });
  const total = items.length;
  const percent = total ? Math.round((correct / total) * 100) : 0;
  return {
    correct,
    total,
    percent,
    passed: percent >= PASS_PERCENT,
    byKind,
    weakLessons: [...wrong].map(([lessonId, n]) => ({ lessonId, wrong: n })).sort((a, b) => b.wrong - a.wrong),
  };
}

/* ---------------- saved results ---------------- */

export interface BookTestRecord {
  best: number;
  last: number;
  attempts: number;
  /** ISO date of the latest attempt. */
  at: string;
  /** ISO date of the first passing attempt, if any. */
  passedAt?: string;
}

export type BookTestRecords = Record<string, BookTestRecord>;

export const bookKey = (level: Level, book: 1 | 2) => `${level}-${book}`;

export function recordAttempt(prev: BookTestRecords, key: string, percent: number, at: string): BookTestRecords {
  const old = prev[key];
  const rec: BookTestRecord = {
    best: Math.max(old?.best ?? 0, percent),
    last: percent,
    attempts: (old?.attempts ?? 0) + 1,
    at,
    passedAt: old?.passedAt ?? (percent >= PASS_PERCENT ? at : undefined),
  };
  if (!rec.passedAt) delete rec.passedAt;
  return { ...prev, [key]: rec };
}

const KEY_PATTERN = new RegExp(`^(${LEVELS.map((l) => l.replace("+", "\\+")).join("|")})-[12]$`);
const pct = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 100;

/** Reads saved results, dropping anything malformed. */
export function parseRecords(raw: string | null): BookTestRecords {
  if (!raw) return {};
  try {
    const v = JSON.parse(raw) as Record<string, Partial<BookTestRecord>>;
    const out: BookTestRecords = {};
    if (!v || typeof v !== "object") return out;
    for (const [k, r] of Object.entries(v)) {
      if (!KEY_PATTERN.test(k) || !r || !pct(r.best) || !pct(r.last) || !Number.isInteger(r.attempts) || typeof r.at !== "string") continue;
      out[k] = { best: r.best!, last: r.last!, attempts: r.attempts!, at: r.at, ...(typeof r.passedAt === "string" ? { passedAt: r.passedAt } : {}) };
    }
    return out;
  } catch {
    return {};
  }
}
