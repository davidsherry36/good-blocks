type SpeechRec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export function speechSupported(): boolean {
  if (typeof window === "undefined") return false;
  const speechWindow = window as Window & {
    SpeechRecognition?: new () => SpeechRec;
    webkitSpeechRecognition?: new () => SpeechRec;
  };
  return Boolean(speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition);
}

export function startDictation(
  onText: (text: string) => void,
  focus: () => void,
  onDone?: () => void,
) {
  const speechWindow = window as Window & {
    SpeechRecognition?: new () => SpeechRec;
    webkitSpeechRecognition?: new () => SpeechRec;
  };
  const Ctor = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
  if (!Ctor) {
    focus();
    onDone?.();
    return;
  }
  const recognition = new Ctor();
  recognition.lang = "en-US";
  recognition.interimResults = false;
  recognition.continuous = false;
  recognition.onresult = (event) => {
    const text = event.results[0]?.[0]?.transcript?.trim();
    if (text) onText(text);
  };
  recognition.onerror = () => {
    focus();
    onDone?.();
  };
  recognition.onend = () => onDone?.();
  try {
    recognition.start();
  } catch {
    focus();
    onDone?.();
  }
}
