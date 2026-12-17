"use client";

import { useTTS } from "@/hooks/use-tts";
import { Icon } from "./Icon";

interface Props {
  text: string;
  id: string;
  label: string;
  /** Accessible name; defaults to the visible label. */
  ariaLabel?: string;
  rateFactor?: number;
  className?: string;
  variant?: "secondary" | "ghost" | "primary";
  compact?: boolean;
}

/** Plays `text` with text-to-speech; becomes a stop button while playing. Hidden if TTS is unsupported. */
export function SpeakButton({ text, id, label, ariaLabel, rateFactor, className = "", variant = "secondary", compact }: Props) {
  const tts = useTTS();
  if (!tts.supported) return null;
  const playing = tts.speakingId === id;
  return (
    <button
      type="button"
      className={`btn btn-${variant} ${compact ? "btn-sm" : ""} ${className}`}
      aria-pressed={playing}
      aria-label={playing ? `إيقاف: ${ariaLabel ?? label}` : (ariaLabel ?? label)}
      onClick={() => (playing ? tts.stop() : tts.speak(text, { id, rateFactor }))}
    >
      <Icon name={playing ? "stop" : "volume"} />
      {!compact || label ? <span>{playing ? "إيقاف" : label}</span> : null}
    </button>
  );
}
