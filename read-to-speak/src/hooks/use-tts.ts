"use client";

import { useCallback, useEffect, useId, useSyncExternalStore } from "react";
import { splitSentences } from "@/lib/words";

/* ---------------- voices ---------------- */

let cachedVoices: SpeechSynthesisVoice[] = [];
const EMPTY_VOICES: SpeechSynthesisVoice[] = [];

function hasSynth(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
}

function subscribeVoices(cb: () => void) {
  if (!hasSynth()) return () => {};
  const synth = window.speechSynthesis;
  const handler = () => {
    cachedVoices = synth.getVoices();
    cb();
  };
  synth.addEventListener("voiceschanged", handler);
  return () => synth.removeEventListener("voiceschanged", handler);
}

function getVoicesSnapshot(): SpeechSynthesisVoice[] {
  if (!hasSynth()) return EMPTY_VOICES;
  if (cachedVoices.length === 0) {
    const v = window.speechSynthesis.getVoices();
    if (v.length) cachedVoices = v;
  }
  return cachedVoices;
}

const NOVELTY = /(novelty|bad news|good news|bells|boing|bubbles|cellos|whisper|zarvox|trinoids|albert|jester|organ|superstar|wobble|hysterical|deranged)/i;

/** Prefer a natural-sounding en-US voice. */
export function pickVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -Infinity;
  for (const v of voices) {
    const lang = v.lang.replace("_", "-").toLowerCase();
    if (!lang.startsWith("en")) continue;
    let score = lang === "en-us" ? 10 : 3;
    if (/natural|neural|online|premium|enhanced/i.test(v.name)) score += 6;
    if (/google us english/i.test(v.name)) score += 5;
    if (/(samantha|aria|jenny|ava|allison|zoe|evan|nathan|michelle|guy)/i.test(v.name)) score += 3;
    if (NOVELTY.test(v.name)) score -= 20;
    if (v.default) score += 1;
    if (score > bestScore) {
      bestScore = score;
      best = v;
    }
  }
  return best;
}

/* ---------------- playback state (shared by every component) ---------------- */

interface PlaybackState {
  speakingId: string | null;
  owner: string | null;
}

let playback: PlaybackState = { speakingId: null, owner: null };
const playbackListeners = new Set<() => void>();
const SERVER_PLAYBACK: PlaybackState = { speakingId: null, owner: null };
let token = 0;

function setPlayback(next: PlaybackState) {
  playback = next;
  for (const l of playbackListeners) l();
}

function subscribePlayback(cb: () => void) {
  playbackListeners.add(cb);
  return () => playbackListeners.delete(cb);
}

/* ---------------- rate preference ---------------- */

const RATE_KEY = "iqra-tts-rate";
export const RATES = [0.7, 0.85, 1, 1.15] as const;
let rate: number | null = null;
const rateListeners = new Set<() => void>();

function getRate(): number {
  if (rate === null) {
    let saved = NaN;
    try {
      // Storage can be blocked (privacy settings); reading it then throws a SecurityError.
      if (typeof window !== "undefined") saved = Number(window.localStorage.getItem(RATE_KEY));
    } catch {}
    rate = RATES.includes(saved as (typeof RATES)[number]) ? saved : 0.85;
  }
  return rate;
}

function subscribeRate(cb: () => void) {
  rateListeners.add(cb);
  return () => rateListeners.delete(cb);
}

export function setSpeechRate(next: number) {
  rate = next;
  try {
    window.localStorage.setItem(RATE_KEY, String(next));
  } catch {}
  for (const l of rateListeners) l();
}

const noop = () => () => {};

/* ---------------- hook ---------------- */

export interface SpeakOptions {
  /** Identifies what is playing so its button can show a "stop" state. */
  id?: string;
  /** Multiplier on the learner's chosen rate (e.g. 0.75 for "slow"). */
  rateFactor?: number;
  onEnd?: () => void;
}

export function useTTS() {
  const owner = useId();
  const supported = useSyncExternalStore(noop, hasSynth, () => false);
  const voices = useSyncExternalStore(subscribeVoices, getVoicesSnapshot, () => EMPTY_VOICES);
  const { speakingId } = useSyncExternalStore(subscribePlayback, () => playback, () => SERVER_PLAYBACK);
  const currentRate = useSyncExternalStore(subscribeRate, getRate, () => 0.85);
  const voice = pickVoice(voices);

  const stop = useCallback(() => {
    if (!hasSynth()) return;
    token++;
    window.speechSynthesis.cancel();
    setPlayback({ speakingId: null, owner: null });
  }, []);

  const speak = useCallback(
    (text: string, opts: SpeakOptions = {}) => {
      if (!hasSynth() || !text.trim()) return;
      const synth = window.speechSynthesis;
      const my = ++token;
      synth.cancel();

      // Chrome cuts off long utterances, so speak sentence by sentence.
      const chunks = splitSentences(text).flatMap((s) => (s.length > 220 ? s.split(/(?<=[,;:])\s+/) : [s]));
      const id = opts.id ?? "tts";
      setPlayback({ speakingId: id, owner });

      chunks.forEach((chunk, i) => {
        const u = new SpeechSynthesisUtterance(chunk);
        const v = pickVoice(synth.getVoices());
        if (v) u.voice = v;
        u.lang = v?.lang ?? "en-US";
        u.rate = Math.max(0.5, Math.min(1.5, getRate() * (opts.rateFactor ?? 1)));
        if (i === chunks.length - 1) {
          u.onend = () => {
            if (my !== token) return;
            setPlayback({ speakingId: null, owner: null });
            opts.onEnd?.();
          };
        }
        u.onerror = () => {
          if (my !== token) return;
          setPlayback({ speakingId: null, owner: null });
        };
        synth.speak(u);
      });
      // Some browsers start paused after a cancel().
      if (synth.paused) synth.resume();
    },
    [owner],
  );

  // Stop speech this component started when it unmounts or is hidden by navigation.
  useEffect(
    () => () => {
      if (playback.owner === owner && hasSynth()) {
        token++;
        window.speechSynthesis.cancel();
        setPlayback({ speakingId: null, owner: null });
      }
    },
    [owner],
  );

  return { supported, speak, stop, speakingId, voiceName: voice?.name ?? null, rate: currentRate };
}
