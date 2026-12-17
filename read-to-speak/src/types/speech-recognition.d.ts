// Minimal Web Speech API recognition types (not shipped in TypeScript's lib.dom).
interface AppSpeechRecognitionEvent extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
}

interface AppSpeechRecognitionErrorEvent extends Event {
  readonly error: string;
  readonly message: string;
}

interface AppSpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: AppSpeechRecognitionEvent) => void) | null;
  onerror: ((event: AppSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

type AppSpeechRecognitionConstructor = new () => AppSpeechRecognition;

interface Window {
  SpeechRecognition?: AppSpeechRecognitionConstructor;
  webkitSpeechRecognition?: AppSpeechRecognitionConstructor;
}
