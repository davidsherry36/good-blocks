"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/client";
import { heuristicAsk, type CoachAsk } from "@/lib/coach";
import { dictationFallbackMessage, speechSupported, startDictation, type DictationHandle } from "@/lib/dictate";
import { formatRange, sameDay } from "@/lib/time";
import type { Activity, Block, PhraseAlias } from "@/lib/types";
import { StoneMark } from "./StoneMark";
import { MicIcon } from "./Icons";

function previewWhen(startedAt: string, endedAt: string): string {
  const start = new Date(startedAt);
  const day = sameDay(start, new Date()) ? "Today" : start.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${day} ${formatRange(startedAt, endedAt)}`;
}

export function TellGoodBlocks({
  activities,
  aliases,
  pins,
  blocks,
  busy,
  onStart,
  onLog,
  onAddAndLog,
  onRemember,
}: {
  activities: Activity[];
  aliases: PhraseAlias[];
  pins: string[];
  blocks: Block[];
  busy: boolean;
  onStart: (activity: Activity, minutes: number) => void;
  onLog: (input: { activityId: string; startedAt: string; endedAt: string; intention: string; oneOffName?: string }) => void;
  onAddAndLog: (input: { name: string; startedAt: string; endedAt: string; intention: string; category?: "body" | "people" | "craft" | "wealth"; stoneId?: string }) => void;
  onRemember: (phrase: string, activityId: string) => Promise<void> | void;
}) {
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [remote, setRemote] = useState<{ phrase: string; answer: CoachAsk } | null>(null);
  const [switchId, setSwitchId] = useState("");
  const session = useRef<DictationHandle | null>(null);
  const visible = activities.filter((activity) => !activity.archived && activity.slug !== "one-off");
  const timeZone = typeof Intl === "undefined" ? undefined : Intl.DateTimeFormat().resolvedOptions().timeZone;

  const local = useMemo(() => {
    const phrase = text.trim();
    if (!phrase) return null;
    return heuristicAsk(phrase, {
      now: new Date(),
      activities,
      pins,
      blocks,
      ticktickTitles: [],
      timeZone,
      aliases,
    });
  }, [activities, aliases, blocks, pins, text, timeZone]);

  const answer = remote?.phrase === text.trim() ? remote.answer : local;

  useEffect(() => {
    return () => session.current?.stop();
  }, []);

  useEffect(() => {
    const phrase = text.trim();
    if (phrase.length < 3) return;
    const timer = window.setTimeout(() => {
      void api<CoachAsk>("/api/coach/ask", {
        method: "POST",
        body: JSON.stringify({ text: phrase, timeZone }),
      })
        .then((result) => setRemote({ phrase, answer: result }))
        .catch(() => undefined);
    }, 420);
    return () => window.clearTimeout(timer);
  }, [text, timeZone, aliases]);

  function clearDraft() {
    setText("");
    setRemote(null);
    setSwitchId("");
    setHint(null);
  }

  function applySpoken(spoken: string) {
    setText(spoken.slice(0, 240));
    setSwitchId("");
    setRemote(null);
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
      onText: applySpoken,
      onFallback: (reason) => setHint(reason),
      onError: (message) => setHint(message),
      onDone: () => {
        session.current = null;
        setListening(false);
      },
    });
  }

  const logAnswer = answer?.kind === "log" ? answer : null;
  const unmatched = answer?.kind === "unmatched" ? answer : null;
  const chosenId = switchId || logAnswer?.activityId || "";
  const chosen = visible.find((activity) => activity.id === chosenId) ?? null;
  const suggested = answer?.kind === "suggest" ? activities.find((item) => item.id === answer.pick.activityId) ?? null : null;
  const target = logAnswer ?? unmatched;

  async function logChosen() {
    if (!chosen || !target || busy) return;
    const remember = logAnswer?.rememberPhrase || (unmatched ? unmatched.title.toLowerCase() : "");
    if (remember) await onRemember(remember, chosen.id);
    onLog({
      activityId: chosen.id,
      startedAt: target.startedAt,
      endedAt: target.endedAt,
      intention: logAnswer?.note || unmatched?.title.toLowerCase() || "",
    });
    clearDraft();
  }

  return (
    <section className="tell-card" aria-label="Tell Good Blocks">
      <form
        className="tell-bar"
        onSubmit={(event) => {
          event.preventDefault();
          if (answer?.kind === "suggest" && suggested) {
            onStart(suggested, answer.pick.minutes);
            clearDraft();
            return;
          }
          void logChosen();
        }}
      >
        <input
          value={text}
          maxLength={240}
          placeholder='Quick log, like "10 min mobility at 7:30"'
          aria-label="Tell Good Blocks"
          onChange={(event) => {
            setText(event.target.value);
            setSwitchId("");
            setRemote(null);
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
        <div className="tell-assign" aria-live="polite">
          <StoneMark stone={suggested.shape} width={44} />
          <span>
            <b>{suggested.shortName}</b>
            <small>{answer.pick.minutes} min</small>
          </span>
          <button className="tell-go" type="button" disabled={busy} onClick={() => { onStart(suggested, answer.pick.minutes); clearDraft(); }}>
            Start
          </button>
        </div>
      ) : null}

      {target ? (
        <div className="tell-assign" aria-live="polite">
          {chosen ? (
            <>
              <StoneMark stone={chosen.shape} width={44} />
              <span>
                <b>{chosen.shortName}</b>
                <small>
                  {target.minutes} min · {previewWhen(target.startedAt, target.endedAt)}
                  {logAnswer?.note ? ` · ${logAnswer.note}` : ""}
                </small>
              </span>
              <button className="tell-go" type="button" disabled={busy} onClick={() => void logChosen()}>
                Log
              </button>
            </>
          ) : (
            <>
              <StoneMark stone={unmatched?.stoneId ?? "make"} width={52} />
              <span>
                <b>{unmatched?.title}</b>
                <small>
                  {unmatched?.minutes} min · {unmatched ? previewWhen(unmatched.startedAt, unmatched.endedAt) : ""}
                </small>
              </span>
            </>
          )}
        </div>
      ) : null}

      {unmatched && !chosen ? (
        <div className="tell-quiet">
          <select
            aria-label="Assign a Good Block"
            value={switchId}
            onChange={(event) => setSwitchId(event.target.value)}
          >
            <option value="">Match to an existing block</option>
            {visible.map((activity) => (
              <option key={activity.id} value={activity.id}>
                {activity.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              onAddAndLog({
                name: unmatched.title,
                startedAt: unmatched.startedAt,
                endedAt: unmatched.endedAt,
                intention: unmatched.note,
                category: unmatched.category,
                stoneId: unmatched.stoneId,
              });
              clearDraft();
            }}
          >
            Create &amp; Log
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              onLog({
                activityId: "",
                startedAt: unmatched.startedAt,
                endedAt: unmatched.endedAt,
                intention: unmatched.note,
                oneOffName: unmatched.title,
              });
              clearDraft();
            }}
          >
            Log as one-off
          </button>
        </div>
      ) : null}
      {answer?.kind === "none" && text.trim() ? <p className="hint">{answer.line}</p> : null}
    </section>
  );
}
