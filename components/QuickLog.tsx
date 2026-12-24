"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORY_BY_ID } from "@/lib/catalog";
import { dictationFallbackMessage, speechSupported, startDictation, type DictationHandle } from "@/lib/dictate";
import { parseLogPhrase } from "@/lib/parse-log";
import { durationMinutesBetween, formatDuration } from "@/lib/time";
import type { Activity } from "@/lib/types";
import { BlockShape3D } from "./BlockShape3D";
import { MicIcon } from "./Icons";
import { TimeField } from "./TimeField";

export function QuickLog({
  activities,
  busy,
  onSave,
}: {
  activities: Activity[];
  busy: boolean;
  onSave: (input: { activityId: string; startedAt: string; endedAt: string; intention: string }) => void | Promise<boolean | void>;
}) {
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceHint, setVoiceHint] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<Date | null>(null);
  const [endedAt, setEndedAt] = useState<Date | null>(null);
  const [activityId, setActivityId] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const session = useRef<DictationHandle | null>(null);
  const parsed = useMemo(() => (text.trim() ? parseLogPhrase(text, activities) : null), [text, activities]);

  useEffect(() => {
    const node = input.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${Math.min(72, node.scrollHeight)}px`;
  }, [text]);

  useEffect(() => {
    return () => session.current?.stop();
  }, []);

  const selectedId = activityId ?? parsed?.activityId ?? null;
  const activity = activities.find((item) => item.id === selectedId) ?? null;
  const start = startedAt ?? parsed?.startedAt ?? null;
  const end = endedAt ?? parsed?.endedAt ?? null;
  const valid = Boolean(activity && start && end && end.getTime() > start.getTime());
  const color = activity ? CATEGORY_BY_ID[activity.category] : null;
  const visible = activities.filter((item) => !item.archived);
  const intention = (note ?? parsed?.intention ?? text).slice(0, 280);

  function applyText(next: string) {
    setText(next);
    setStartedAt(null);
    setEndedAt(null);
    setActivityId(null);
    setNote(null);
  }

  function stopListening() {
    session.current?.stop();
    session.current = null;
    setListening(false);
  }

  function toggleMic() {
    if (listening) {
      stopListening();
      return;
    }
    setVoiceHint(null);
    if (!speechSupported()) {
      setVoiceHint(dictationFallbackMessage());
      input.current?.focus();
      return;
    }
    setListening(true);
    session.current = startDictation({
      onText: (spoken) => applyText(spoken.slice(0, 280)),
      onFallback: (reason) => {
        setVoiceHint(reason);
        input.current?.focus();
      },
      onError: (message) => setVoiceHint(message),
      onDone: () => {
        session.current = null;
        setListening(false);
      },
    });
  }

  async function save() {
    if (!activity || !start || !end || !valid || busy) return;
    const saved = await onSave({
      activityId: activity.id,
      startedAt: start.toISOString(),
      endedAt: end.toISOString(),
      intention,
    });
    if (saved === false) return;
    applyText("");
    setVoiceHint(null);
  }

  return (
    <div className="quick-log">
      <div className={`quick-bar${listening ? " listening" : ""}`}>
        <textarea
          ref={input}
          rows={1}
          value={text}
          placeholder={listening ? "Listening…" : "Quick log a block, or tap the mic"}
          aria-label="Quick log"
          onChange={(event) => applyText(event.target.value.slice(0, 280))}
        />
        <button
          className={`mic${listening ? " on" : ""}`}
          type="button"
          aria-label={listening ? "Stop listening" : "Speak a quick log"}
          aria-pressed={listening}
          onClick={toggleMic}
        >
          <MicIcon />
        </button>
      </div>
      {listening ? (
        <p className="quick-listen" aria-live="polite">
          Listening. Tap the mic again to stop.
        </p>
      ) : null}
      {voiceHint ? <p className="hint">{voiceHint}</p> : null}
      {parsed ? (
        <div className="quick-preview">
          <label className="quick-pick">
            <span>Good Block</span>
            <select
              value={selectedId ?? ""}
              aria-label="Matched Good Block"
              onChange={(event) => setActivityId(event.target.value || null)}
            >
              <option value="">Choose a block</option>
              {visible.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          {activity && color && start && end ? (
            <>
              <div className="quick-match">
                <span className="log-ic">
                  <BlockShape3D shape={activity.shape} color={activity.color} size={32} />
                </span>
                <span>
                  <b>{activity.name}</b>
                  <small>
                    {formatDuration(Math.max(0, end.getTime() - start.getTime()))} · {durationMinutesBetween(start, end)} min
                  </small>
                </span>
              </div>
              <div className="time-card inset">
                <TimeField
                  label="Start Time"
                  value={start}
                  onChange={(next) => {
                    setStartedAt(next);
                    if (end.getTime() <= next.getTime()) setEndedAt(new Date(next.getTime() + parsed.durationMinutes * 60_000));
                  }}
                />
                <TimeField label="End Time" value={end} onChange={setEndedAt} />
              </div>
              <label className="quick-note-edit">
                <span>Note</span>
                <textarea
                  rows={2}
                  value={intention}
                  maxLength={280}
                  aria-label="Quick log note"
                  onChange={(event) => setNote(event.target.value.slice(0, 280))}
                />
              </label>
              {!valid ? <div className="error">End Time needs to be after Start Time.</div> : null}
              <button className="cta compact" type="button" disabled={busy || !valid} onClick={() => void save()}>
                Add Block
              </button>
            </>
          ) : (
            <p className="hint">I could not match that to a Good Block yet. Choose one above, or try “walk” or “mom”.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
