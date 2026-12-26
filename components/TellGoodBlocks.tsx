"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/client";
import { heuristicAsk, type CoachAsk } from "@/lib/coach";
import { dictationFallbackMessage, speechSupported, startDictation, type DictationHandle } from "@/lib/dictate";
import { formatRange, sameDay } from "@/lib/time";
import type { Activity, Block, PhraseAlias } from "@/lib/types";
import { BlockShape3D } from "./BlockShape3D";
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
  onAddAndLog: (input: { name: string; startedAt: string; endedAt: string; intention: string }) => void;
  onRemember: (phrase: string, activityId: string) => Promise<void> | void;
}) {
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [remote, setRemote] = useState<{ phrase: string; answer: CoachAsk } | null>(null);
  const [switchId, setSwitchId] = useState("");
  const [remembered, setRemembered] = useState<string | null>(null);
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
    setRemembered(null);
    setHint(null);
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
      onText: (spoken) => {
        setText(spoken.slice(0, 240));
        setSwitchId("");
        setRemembered(null);
        setRemote(null);
      },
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
  const rememberPhrase = logAnswer?.rememberPhrase && !remembered ? logAnswer.rememberPhrase : null;
  const canLog = Boolean(chosen && (logAnswer || unmatched));

  function logChosen() {
    const target = logAnswer ?? unmatched;
    if (!chosen || !target || busy) return;
    onLog({
      activityId: chosen.id,
      startedAt: target.startedAt,
      endedAt: target.endedAt,
      intention: logAnswer?.note || unmatched?.title.toLowerCase() || "",
    });
    clearDraft();
  }

  async function rememberChosen() {
    if (!rememberPhrase || !chosen) return;
    await onRemember(rememberPhrase, chosen.id);
    setRemembered(rememberPhrase);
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
          if (canLog) logChosen();
        }}
      >
        <input
          value={text}
          maxLength={240}
          placeholder="10 min mobility at 7:30, or ask"
          aria-label="Tell Good Blocks"
          onChange={(event) => {
            setText(event.target.value);
            setSwitchId("");
            setRemembered(null);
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
      <p className="tell-help">Matches as you type and learns shortcuts like mobility → Workout.</p>
      {hint ? <p className="hint">{hint}</p> : null}

      {answer?.kind === "suggest" && suggested ? (
        <div className="tell-preview" aria-live="polite">
          <div className="tell-match">
            <BlockShape3D shape={suggested.shape} color={suggested.color} size={36} shadow={false} />
            <span>
              <b>{suggested.shortName}</b>
              <small>{answer.pick.minutes} min · suggestion</small>
            </span>
          </div>
          <p>{answer.pick.line}</p>
          <button className="coach-start" type="button" disabled={busy} onClick={() => { onStart(suggested, answer.pick.minutes); clearDraft(); }}>
            Start {suggested.shortName}
          </button>
        </div>
      ) : null}

      {logAnswer || unmatched ? (
        <div className="tell-preview" aria-live="polite">
          {chosen ? (
            <div className="tell-match">
              <BlockShape3D shape={chosen.shape} color={chosen.color} size={36} shadow={false} />
              <span>
                <b>{chosen.name}</b>
                <small>
                  {(logAnswer ?? unmatched)!.minutes} min · {previewWhen((logAnswer ?? unmatched)!.startedAt, (logAnswer ?? unmatched)!.endedAt)}
                </small>
              </span>
            </div>
          ) : (
            <p>{unmatched?.line}</p>
          )}
          {logAnswer?.note ? <em>{logAnswer.note}</em> : unmatched ? <em>{unmatched.title}</em> : null}
          {rememberPhrase && chosen ? (
            <button className="tell-alias" type="button" onClick={() => void rememberChosen()}>
              Matched to {chosen.shortName} · Remember &apos;{rememberPhrase}&apos; → {chosen.shortName}
            </button>
          ) : null}
          {remembered && chosen ? (
            <p className="tell-remembered">Remembered &apos;{remembered}&apos; → {chosen.shortName}</p>
          ) : null}
          {logAnswer?.matchSource === "learned" && logAnswer.note ? (
            <p className="tell-remembered">Matched to {chosen?.shortName ?? logAnswer.activityName} · {logAnswer.note}</p>
          ) : null}
          <label className="tell-switch">
            <span>{chosen ? "Use a different Good Block" : "Match to a Good Block"}</span>
            <select
              aria-label="Switch to an existing Good Block"
              value={chosenId}
              onChange={(event) => setSwitchId(event.target.value)}
            >
              <option value="">Choose a block</option>
              {visible.map((activity) => (
                <option key={activity.id} value={activity.id}>
                  {activity.name}
                </option>
              ))}
            </select>
          </label>
          {canLog ? (
            <button className="coach-start" type="button" disabled={busy} onClick={logChosen}>
              Log
            </button>
          ) : null}
          {unmatched || rememberPhrase ? (
            <div className="tell-secondary">
              <button
                className="coach-swap"
                type="button"
                disabled={busy}
                onClick={() => {
                  const target = unmatched ?? logAnswer;
                  if (!target) return;
                  onAddAndLog({
                    name: unmatched?.title ?? rememberPhrase ?? target.line,
                    startedAt: target.startedAt,
                    endedAt: target.endedAt,
                    intention: target.note,
                  });
                  clearDraft();
                }}
              >
                Create new Good Block
              </button>
              <button
                className="coach-swap"
                type="button"
                disabled={busy}
                onClick={() => {
                  const target = unmatched ?? logAnswer;
                  if (!target) return;
                  onLog({
                    activityId: "",
                    startedAt: target.startedAt,
                    endedAt: target.endedAt,
                    intention: target.note,
                    oneOffName: unmatched?.title ?? rememberPhrase ?? "One-off block",
                  });
                  clearDraft();
                }}
              >
                Log as one-off
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
      {answer?.kind === "none" && text.trim() ? <p className="hint">{answer.line}</p> : null}
    </section>
  );
}
