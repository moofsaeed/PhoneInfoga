/**
 * Word utilities shared by the server (validation, prompts) and the client
 * (highlighting, word tracking, shadowing score). Pure functions, no I/O.
 */

export interface WordLike {
  word: string;
  forms: string[];
}

/** All surface forms of a target word, base word first, de-duplicated (case-insensitive). */
export function formsOf(w: WordLike): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const f of [w.word, ...w.forms]) {
    const t = f.trim();
    const k = t.toLowerCase();
    if (t && !seen.has(k)) {
      seen.add(k);
      out.push(t);
    }
  }
  return out;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Normalise curly apostrophes so "don't" and "don’t" match. */
export function normalizeApostrophes(s: string): string {
  return s.replace(/[‘’ʼ]/g, "'");
}

/**
 * A regex source that matches one form as a whole word/phrase.
 * Spaces inside phrases match any run of whitespace.
 */
function formPattern(form: string): string {
  return escapeRegExp(normalizeApostrophes(form)).replace(/\s+/g, "\\s+");
}

const BEFORE = "(?<![\\p{L}\\p{N}'])";
const AFTER = "(?![\\p{L}\\p{N}])";

/** Count how many times any form of `w` appears in `text`. */
export function countWordUses(text: string, w: WordLike): number {
  const forms = formsOf(w).sort((a, b) => b.length - a.length);
  if (forms.length === 0) return 0;
  const re = new RegExp(`${BEFORE}(?:${forms.map(formPattern).join("|")})${AFTER}`, "giu");
  return normalizeApostrophes(text).match(re)?.length ?? 0;
}

/** Words (base form) whose forms never appear in the passage. */
export function findMissingWords(text: string, words: WordLike[]): string[] {
  return words.filter((w) => countWordUses(text, w) === 0).map((w) => w.word);
}

export type TextSegment = { type: "text"; text: string } | { type: "word"; text: string; wordIndex: number };

/** Split `text` into plain segments and target-word segments (any form, case-insensitive). */
export function segmentText(text: string, words: WordLike[]): TextSegment[] {
  const entries: { form: string; wordIndex: number }[] = [];
  words.forEach((w, wordIndex) => formsOf(w).forEach((form) => entries.push({ form, wordIndex })));
  if (entries.length === 0) return [{ type: "text", text }];
  entries.sort((a, b) => b.form.length - a.form.length);

  const lookup = new Map(entries.map((e) => [normalizeApostrophes(e.form).toLowerCase().replace(/\s+/g, " "), e.wordIndex]));
  const re = new RegExp(`${BEFORE}(?:${entries.map((e) => formPattern(e.form)).join("|")})${AFTER}`, "giu");
  const source = normalizeApostrophes(text);

  const segments: TextSegment[] = [];
  let last = 0;
  for (const m of source.matchAll(re)) {
    const start = m.index ?? 0;
    if (start > last) segments.push({ type: "text", text: text.slice(last, start) });
    const original = text.slice(start, start + m[0].length);
    const wordIndex = lookup.get(m[0].toLowerCase().replace(/\s+/g, " ")) ?? 0;
    segments.push({ type: "word", text: original, wordIndex });
    last = start + m[0].length;
  }
  if (last < text.length) segments.push({ type: "text", text: text.slice(last) });
  return segments;
}

/** Split a passage into sentences for shadowing and for chunked text-to-speech. */
export function splitSentences(text: string): string[] {
  const compact = text.replace(/\s+/g, " ").trim();
  if (!compact) return [];
  const parts = compact.match(/[^.!?]+(?:[.!?]+["')\]]*|$)/g) ?? [compact];
  return parts.map((s) => s.trim()).filter(Boolean);
}

/** Lower-case word tokens (letters, digits, inner apostrophes). */
export function tokenize(text: string): string[] {
  return normalizeApostrophes(text.toLowerCase()).match(/[\p{L}\p{N}]+(?:'[\p{L}]+)*/gu) ?? [];
}

/**
 * Share (0-100) of the sentence's words that appear in what the learner said.
 * Each spoken word can satisfy one sentence word (multiset match), order ignored.
 */
export function matchPercent(sentence: string, spoken: string): number {
  const target = tokenize(sentence);
  if (target.length === 0) return 0;
  const bag = new Map<string, number>();
  for (const t of tokenize(spoken)) bag.set(t, (bag.get(t) ?? 0) + 1);
  let hits = 0;
  for (const t of target) {
    const n = bag.get(t) ?? 0;
    if (n > 0) {
      hits++;
      bag.set(t, n - 1);
    }
  }
  return Math.round((hits / target.length) * 100);
}

const normalizeAnswer = (s: string) =>
  normalizeApostrophes(s)
    .toLowerCase()
    .replace(/[^a-z' -]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** True when a typed or spoken answer contains the word or one of its forms as a whole word. */
export function answerMatches(answer: string, info: WordLike): boolean {
  const said = ` ${normalizeAnswer(answer)} `;
  return [info.word, ...info.forms].some((f) => f && said.includes(` ${normalizeAnswer(f)} `));
}

/** Where the first form of `w` appears in `text` (whole word), or null. Longer forms win. */
export function findForm(text: string, w: WordLike): { index: number; length: number } | null {
  const forms = formsOf(w).sort((a, b) => b.length - a.length);
  if (forms.length === 0) return null;
  const re = new RegExp(`${BEFORE}(?:${forms.map(formPattern).join("|")})${AFTER}`, "iu");
  const m = re.exec(normalizeApostrophes(text));
  return m ? { index: m.index, length: m[0].length } : null;
}
