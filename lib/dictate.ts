type SpeechResult = ArrayLike<{ transcript: string }> & { isFinal?: boolean };

type SpeechRec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { resultIndex?: number; results: ArrayLike<SpeechResult> }) => void) | null;
  onerror: ((event?: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
};

export type DictationHandle = {
  stop: () => void;
};

export type DictationOptions = {
  onText: (text: string, meta: { final: boolean }) => void;
  onFallback: (reason: string) => void;
  onDone?: () => void;
  onError?: (message: string) => void;
};

function speechCtor(): (new () => SpeechRec) | null {
  if (typeof window === "undefined") return null;
  const speechWindow = window as Window & {
    SpeechRecognition?: new () => SpeechRec;
    webkitSpeechRecognition?: new () => SpeechRec;
  };
  return speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition || null;
}

export function speechSupported(): boolean {
  return Boolean(speechCtor());
}

export function isStandaloneDisplay(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return Boolean(nav.standalone) || window.matchMedia("(display-mode: standalone)").matches;
}

export function dictationFallbackMessage(): string {
  if (isStandaloneDisplay()) {
    return "Voice capture isn’t available in the Home Screen app. Tap the field and use the keyboard mic, or type the block.";
  }
  return "Voice capture isn’t available here. Tap the field and use the keyboard mic, or type the block.";
}

function transcriptFrom(event: { resultIndex?: number; results: ArrayLike<SpeechResult> }): { text: string; final: boolean } {
  let text = "";
  let final = true;
  for (let i = 0; i < event.results.length; i += 1) {
    const result = event.results[i];
    text += `${result?.[0]?.transcript ?? ""} `;
    if (result && result.isFinal === false) final = false;
  }
  return { text: text.replace(/\s+/g, " ").trim(), final };
}

export function startDictation(options: DictationOptions): DictationHandle {
  const Ctor = speechCtor();
  if (!Ctor) {
    options.onFallback(dictationFallbackMessage());
    options.onDone?.();
    return { stop() {} };
  }

  let finished = false;
  const recognition = new Ctor();
  const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  recognition.lang = "en-US";
  recognition.interimResults = true;
  recognition.continuous = !iOS;

  const finish = () => {
    if (finished) return;
    finished = true;
    options.onDone?.();
  };

  recognition.onresult = (event) => {
    try {
      const next = transcriptFrom(event);
      if (next.text) options.onText(next.text, { final: next.final });
    } catch {
      options.onError?.("I could not read that speech. Try again, or type the block.");
    }
  };
  recognition.onerror = (event) => {
    const code = event?.error ?? "";
    if (code === "aborted" || code === "no-speech") {
      finish();
      return;
    }
    if (code === "not-allowed" || code === "service-not-allowed") {
      options.onFallback("Microphone access was blocked. Tap the field and use the keyboard mic, or type the block.");
    } else {
      options.onFallback(dictationFallbackMessage());
    }
    finish();
  };
  recognition.onend = () => finish();

  try {
    recognition.start();
  } catch {
    options.onFallback(dictationFallbackMessage());
    finish();
  }

  return {
    stop() {
      try {
        recognition.stop();
      } catch {
        try {
          recognition.abort?.();
        } catch {
          finish();
        }
      }
    },
  };
}
