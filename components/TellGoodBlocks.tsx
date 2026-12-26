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
  onAddAndLog,
}: {
  activities: Activity[];
  busy: boolean;
  onStart: (activity: Activity, minutes: number) => void;
  onLog: (input: { activityId: string; startedAt: string; endedAt: string; intention: string; oneOffName?: string }) => void;
  onAddAndLog: (input: { name: string; startedAt: string; endedAt: string; intention: string }) => void;
}) {
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [answer, setAnswer] = useState<CoachAsk | null>(null);
  const [working, setWorking] = useState(false);
  const [switchId, setSwitchId] = useState("");
  const session = useRef<DictationHandle | null>(null);
  const visible = activities.filter((activity) => !activity.archived && activity.slug !== "one-off");

  useEffect(() => {
    return () => session.current?.stop();
  }, []);

  async function submit(next = text) {
    const phrase = next.trim();
    if (!phrase || working) return;
    setWorking(true);
    setHint(null);
    setSwitchId("");
    try {
      const result = await api<CoachAsk>("/api/coach/ask", {
        method: "POST",
        body: JSON.stringify({
          text: phrase,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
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
  const logTarget = answer?.kind === "log" || answer?.kind === "unmatched" ? answer : null;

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
      {logTarget ? (
        <div className="tell-answer">
          <p>{logTarget.line}</p>
          {logTarget.note ? <em>{logTarget.note}</em> : null}
          <label className="tell-switch">
            <span>Use a Good Block</span>
            <select
              aria-label="Switch to an existing Good Block"
              value={switchId || (answer?.kind === "log" ? answer.activityId : "")}
              onChange={(event) => setSwitchId(event.target.value)}
            >
              <option value="">{answer?.kind === "unmatched" ? "Choose a block" : "Keep this match"}</option>
              {visible.map((activity) => (
                <option key={activity.id} value={activity.id}>
                  {activity.name}
                </option>
              ))}
            </select>
          </label>
          {switchId || answer?.kind === "log" ? (
            <button
              className="coach-start"
              type="button"
              disabled={busy}
              onClick={() => {
                onLog({
                  activityId: switchId || (answer?.kind === "log" ? answer.activityId : ""),
                  startedAt: logTarget.startedAt,
                  endedAt: logTarget.endedAt,
                  intention: logTarget.note,
                });
                setAnswer(null);
                setText("");
                setSwitchId("");
              }}
            >
              Log it
            </button>
          ) : null}
          {answer?.kind === "unmatched" ? (
            <>
              <button
                className="coach-start"
                type="button"
                disabled={busy}
                onClick={() => {
                  onAddAndLog({
                    name: answer.title,
                    startedAt: answer.startedAt,
                    endedAt: answer.endedAt,
                    intention: answer.note,
                  });
                  setAnswer(null);
                  setText("");
                  setSwitchId("");
                }}
              >
                Add as new Good Block & log
              </button>
              <button
                className="coach-swap"
                type="button"
                disabled={busy}
                onClick={() => {
                  onLog({
                    activityId: "",
                    startedAt: answer.startedAt,
                    endedAt: answer.endedAt,
                    intention: answer.note,
                    oneOffName: answer.title,
                  });
                  setAnswer(null);
                  setText("");
                  setSwitchId("");
                }}
              >
                Log as one-off block
              </button>
            </>
          ) : null}
        </div>
      ) : null}
      {answer?.kind === "none" ? <p className="hint">{answer.line}</p> : null}
    </section>
  );
}
