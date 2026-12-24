type SpeechRec = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  start: () => void;
};

export function startDictation(onText: (text: string) => void, focus: () => void) {
  const speechWindow = window as Window & {
    SpeechRecognition?: new () => SpeechRec;
    webkitSpeechRecognition?: new () => SpeechRec;
  };
  const Ctor = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
  if (!Ctor) {
    focus();
    return;
  }
  const recognition = new Ctor();
  recognition.lang = "en-US";
  recognition.interimResults = false;
  recognition.onresult = (event) => {
    const text = event.results[0]?.[0]?.transcript?.trim();
    if (text) onText(text);
  };
  try {
    recognition.start();
  } catch {
    focus();
  }
}
