"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import type { CoachAsk } from "@/lib/coach";
import { dictationFallbackMessage, speechSupported, startDictation, type DictationHandle } from "@/lib/dictate";
import type { Activity } from "@/lib/types";
import { MicIcon } from "./Icons";

export function TellGoodBlocks({
  activities,
  busy,
  onStart,
  onLog,
}: {
  activities: Activity[];
  busy: boolean;
  onStart: (activity: Activity, minutes: number) => void;
  onLog: (input: { activityId: string; startedAt: string; endedAt: string; intention: string }) => void;
}) {
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [answer, setAnswer] = useState<CoachAsk | null>(null);
  const [working, setWorking] = useState(false);
  const session = useRef<DictationHandle | null>(null);

  useEffect(() => {
    return () => session.current?.stop();
  }, []);

  async function submit(next = text) {
    const phrase = next.trim();
    if (!phrase || working) return;
    setWorking(true);
    setHint(null);
    try {
      const result = await api<CoachAsk>("/api/coach/ask", {
        method: "POST",
        body: JSON.stringify({ text: phrase }),
      });
      setAnswer(result);
    } catch (error) {
      setHint(error instanceof Error ? error.message : "Could not read that just now.");
    } finally {
      setWorking(false);
    }
  }

  function toggleMic() {
    if (listening) {
      session.current?.stop();
      session.current = null;
      setListening(false);
      return;
    }
    if (!speechSupported()) {
      setHint(dictationFallbackMessage());
      return;
    }
    setListening(true);
    session.current = startDictation({
      onText: (spoken, meta) => {
        if (!meta.final) return;
        setText(spoken.slice(0, 240));
        void submit(spoken.slice(0, 240));
      },
      onFallback: (reason) => setHint(reason),
      onError: (message) => setHint(message),
      onDone: () => {
        session.current = null;
        setListening(false);
      },
    });
  }

  const suggested = answer?.kind === "suggest" ? activities.find((item) => item.id === answer.pick.activityId) ?? null : null;

  return (
    <section className="tell-card" aria-label="Tell Good Blocks">
      <form
        className="tell-bar"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <input
          value={text}
          maxLength={240}
          placeholder="Tell Good Blocks"
          aria-label="Tell Good Blocks"
          onChange={(event) => {
            setText(event.target.value);
            setAnswer(null);
          }}
        />
        <button
          className={`mic${listening ? " on" : ""}`}
          type="button"
          aria-label={listening ? "Stop listening" : "Speak to Good Blocks"}
          aria-pressed={listening}
          onClick={toggleMic}
        >
          <MicIcon />
        </button>
      </form>
      {hint ? <p className="hint">{hint}</p> : null}
      {answer?.kind === "suggest" && suggested ? (
        <div className="tell-answer">
          <p>{answer.pick.line}</p>
          <button className="coach-start" type="button" disabled={busy} onClick={() => onStart(suggested, answer.pick.minutes)}>
            Start {suggested.shortName}
          </button>
        </div>
      ) : null}
      {answer?.kind === "log" ? (
        <div className="tell-answer">
          <p>{answer.line}</p>
          {answer.note ? <em>{answer.note}</em> : null}
          <button
            className="coach-start"
            type="button"
            disabled={busy}
            onClick={() =>
              onLog({
                activityId: answer.activityId,
                startedAt: answer.startedAt,
                endedAt: answer.endedAt,
                intention: answer.note,
              })
            }
          >
            Log it
          </button>
        </div>
      ) : null}
      {answer?.kind === "none" ? <p className="hint">{answer.line}</p> : null}
    </section>
  );
}
