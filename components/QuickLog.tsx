"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORY_BY_ID } from "@/lib/catalog";
import { speechSupported, startDictation } from "@/lib/dictate";
import { parseLogPhrase } from "@/lib/parse-log";
import { durationMinutesBetween, formatDuration } from "@/lib/time";
import type { Activity } from "@/lib/types";
import { ActivityIcon, MicIcon } from "./Icons";
import { TimeField } from "./TimeField";

export function QuickLog({
  activities,
  busy,
  onSave,
}: {
  activities: Activity[];
  busy: boolean;
  onSave: (input: { activityId: string; startedAt: string; endedAt: string; intention: string }) => void;
}) {
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [startedAt, setStartedAt] = useState<Date | null>(null);
  const [endedAt, setEndedAt] = useState<Date | null>(null);
  const [activityId, setActivityId] = useState<string | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const parsed = useMemo(() => (text.trim() ? parseLogPhrase(text, activities) : null), [text, activities]);

  useEffect(() => {
    const node = input.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${Math.min(72, node.scrollHeight)}px`;
  }, [text]);
  const selectedId = activityId ?? parsed?.activityId ?? null;
  const activity = activities.find((item) => item.id === selectedId) ?? null;
  const start = startedAt ?? parsed?.startedAt ?? null;
  const end = endedAt ?? parsed?.endedAt ?? null;
  const valid = Boolean(activity && start && end && end.getTime() > start.getTime());
  const color = activity ? CATEGORY_BY_ID[activity.category] : null;

  function applyText(next: string) {
    setText(next);
    setStartedAt(null);
    setEndedAt(null);
    setActivityId(null);
  }

  return (
    <div className="quick-log">
      <div className="quick-bar">
        <textarea
          ref={input}
          rows={1}
          value={text}
          placeholder="Quick log a block, or tap the mic"
          aria-label="Quick log"
          onChange={(event) => applyText(event.target.value.slice(0, 280))}
        />
        <button
          className={`mic${listening ? " on" : ""}`}
          type="button"
          aria-label="Speak a quick log"
          onClick={() => {
            setListening(true);
            startDictation(
              (spoken) => applyText(spoken),
              () => input.current?.focus(),
              () => setListening(false),
            );
            if (!speechSupported()) input.current?.focus();
          }}
        >
          <MicIcon />
        </button>
      </div>
      {parsed ? (
        <div className="quick-preview">
          {activity && color && start && end ? (
            <>
              <div className="quick-match">
                <span className="log-ic" style={{ background: color.tint, color: color.color }}>
                  <ActivityIcon name={activity.icon} size={18} />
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
              <p className="quick-note">{parsed.intention}</p>
              {!valid ? <div className="error">End Time needs to be after Start Time.</div> : null}
              <button
                className="cta compact"
                type="button"
                disabled={busy || !valid}
                onClick={() => {
                  if (!activity || !start || !end || !valid) return;
                  onSave({
                    activityId: activity.id,
                    startedAt: start.toISOString(),
                    endedAt: end.toISOString(),
                    intention: parsed.intention,
                  });
                  applyText("");
                }}
              >
                Add Block
              </button>
            </>
          ) : (
            <p className="hint">I could not match that to a Good Block yet. Try the activity name, like “walk” or “mom”.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
