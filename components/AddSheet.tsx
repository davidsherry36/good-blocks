"use client";

import { useMemo, useRef, useState } from "react";
import { CATEGORY_BY_ID, TARGETS, defaultMinutesFor, targetFromMinutes } from "@/lib/catalog";
import { startDictation, type DictationHandle } from "@/lib/dictate";
import { durationMinutesBetween, formatDuration } from "@/lib/time";
import type { Activity, TargetMinutes } from "@/lib/types";
import { ActivityPicker } from "./ActivityPicker";
import { ClockIcon, CloseIcon, MicIcon, PencilIcon, PlayIcon } from "./Icons";
import { QuickLog } from "./QuickLog";
import { TimeField } from "./TimeField";

export function AddSheet({
  activities,
  busy,
  error,
  initialActivityId = null,
  initialMode = "timer",
  onClose,
  onStart,
  onSaveManual,
}: {
  activities: Activity[];
  busy: boolean;
  error: string | null;
  initialActivityId?: string | null;
  initialMode?: "timer" | "manual";
  onClose: () => void;
  onStart: (activityId: string, target: TargetMinutes, intention: string) => void;
  onSaveManual: (input: { activityId: string; startedAt: string; endedAt: string; intention: string }) => void | Promise<boolean | void>;
}) {
  const initialActivity = activities.find((activity) => activity.id === initialActivityId) ?? null;
  const initialMinutes = initialActivity ? defaultMinutesFor(initialActivity.slug) : 45;
  const [mode, setMode] = useState<"timer" | "manual">(initialMode);
  const [activityId, setActivityId] = useState<string | null>(initialActivity?.id ?? null);
  const [target, setTarget] = useState<TargetMinutes>(targetFromMinutes(initialMinutes) ?? initialMinutes);
  const [intention, setIntention] = useState("");
  const now = useMemo(() => new Date(), []);
  const [startedAt, setStartedAt] = useState(() => new Date(now.getTime() - initialMinutes * 60_000));
  const [endedAt, setEndedAt] = useState(now);
  const [localError, setLocalError] = useState<string | null>(null);
  const intentionRef = useRef<HTMLInputElement>(null);
  const dictation = useRef<DictationHandle | null>(null);
  const [listening, setListening] = useState(false);
  const selected = activities.find((activity) => activity.id === activityId) ?? null;
  const accent = selected ? CATEGORY_BY_ID[selected.category].color : "#7ebea4";
  const visibleCount = activities.filter((activity) => !activity.archived).length;
  const valid = endedAt.getTime() > startedAt.getTime();

  function chooseActivity(id: string) {
    setActivityId(id);
    const activity = activities.find((item) => item.id === id);
    const minutes = defaultMinutesFor(activity?.slug);
    setTarget(targetFromMinutes(minutes) ?? minutes);
    if (mode === "manual") {
      setEndedAt(new Date());
      setStartedAt(new Date(Date.now() - minutes * 60_000));
    }
  }

  function applyDuration(minutes: number) {
    setEndedAt(new Date(startedAt.getTime() + minutes * 60_000));
    setLocalError(null);
  }

  return (
    <div className="sheet" role="dialog" aria-label="Add Block">
      <div className="sheet-inner">
        <div className="nav">
          <button className="ghost" type="button" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
          <div className="ti">Add Block</div>
          <div className="ghost" aria-hidden="true">
            <ClockIcon size={20} />
          </div>
        </div>
        <div className="sheet-scroll">
          <QuickLog activities={activities} busy={busy} onSave={onSaveManual} />
          <div className="seg" style={{ ["--seg-count" as string]: 2, ["--seg-index" as string]: mode === "timer" ? 0 : 1 }}>
            <i className="seg-thumb" />
            <button type="button" className={mode === "timer" ? "on" : ""} onClick={() => setMode("timer")}>
              <ClockIcon />
              Timer
            </button>
            <button type="button" className={mode === "manual" ? "on" : ""} onClick={() => setMode("manual")}>
              <PencilIcon />
              Manual
            </button>
          </div>
          <div className="lbl">
            <div className="a">Activity</div>
            <div className="b">All {visibleCount} · pick one</div>
          </div>
          <ActivityPicker activities={activities} selectedId={activityId} onSelect={chooseActivity} />

          {mode === "timer" ? (
            <>
              <div className="lbl">
                <div className="a">Target length</div>
                <div className="b">Optional · counts up either way</div>
              </div>
              <div className="durs">
                {TARGETS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    className={target === item.value ? "on" : ""}
                    style={target === item.value ? { background: accent } : undefined}
                    onClick={() => setTarget(item.value)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="lbl">
                <div className="a">When</div>
                <div className="b">Tap a time to edit</div>
              </div>
              <div className="time-card">
                <TimeField
                  label="Start Time"
                  value={startedAt}
                  onChange={(next) => {
                    setStartedAt(next);
                    if (endedAt.getTime() <= next.getTime()) {
                      setEndedAt(new Date(next.getTime() + defaultMinutesFor(selected?.slug) * 60_000));
                    }
                  }}
                />
                <TimeField label="End Time" value={endedAt} onChange={setEndedAt} />
                <div className="time-duration">
                  Duration {valid ? formatDuration(endedAt.getTime() - startedAt.getTime()) : "—"}
                  {valid ? ` · ${durationMinutesBetween(startedAt, endedAt)} min` : ""}
                </div>
              </div>
              <div className="lbl">
                <div className="a">Quick length</div>
                <div className="b">Sets the end time</div>
              </div>
              <div className="durs">
                {[15, 30, 45, 60].map((minutes) => (
                  <button key={minutes} type="button" onClick={() => applyDuration(minutes)}>
                    {minutes}m
                  </button>
                ))}
              </div>
              {!valid ? <div className="error">End Time needs to be after Start Time.</div> : null}
            </>
          )}

          {localError || error ? <div className="error">{localError || error}</div> : null}
        </div>
        <div className="note-dock">
          <div className="lbl">
            <div className="a">Note</div>
            <div className="b">Optional, one line</div>
          </div>
          <div className="intent-box note-box">
            <input
              ref={intentionRef}
              value={intention}
              maxLength={140}
              placeholder="One line, optional"
              aria-label="Note"
              onChange={(event) => setIntention(event.target.value.slice(0, 140))}
            />
            <button
              className={`mic${listening ? " on" : ""}`}
              type="button"
              aria-label={listening ? "Stop listening" : "Dictate intention"}
              aria-pressed={listening}
              onClick={() => {
                if (listening) {
                  dictation.current?.stop();
                  dictation.current = null;
                  setListening(false);
                  return;
                }
                setListening(true);
                dictation.current = startDictation({
                  onText: (text, meta) => {
                    if (!meta.final) return;
                    setIntention((current) => (current ? `${current} ${text}` : text).slice(0, 140));
                  },
                  onFallback: () => intentionRef.current?.focus(),
                  onDone: () => {
                    dictation.current = null;
                    setListening(false);
                  },
                });
              }}
            >
              <MicIcon />
            </button>
          </div>
        </div>
        {mode === "manual" ? (
          <div className="note-actions sheet-actions">
            <button
              className="note-skip"
              type="button"
              disabled={busy || !activityId || !valid}
              onClick={() => {
                if (!activityId) return;
                if (!valid) {
                  setLocalError("End Time needs to be after Start Time.");
                  return;
                }
                onSaveManual({
                  activityId,
                  startedAt: startedAt.toISOString(),
                  endedAt: endedAt.toISOString(),
                  intention: "",
                });
              }}
            >
              Skip
            </button>
            <button
              className="note-save"
              type="button"
              disabled={busy || !activityId || !valid}
              onClick={() => {
                if (!activityId) return;
                if (!valid) {
                  setLocalError("End Time needs to be after Start Time.");
                  return;
                }
                onSaveManual({
                  activityId,
                  startedAt: startedAt.toISOString(),
                  endedAt: endedAt.toISOString(),
                  intention: intention.trim(),
                });
              }}
            >
              Save
            </button>
          </div>
        ) : (
          <button
            className="cta"
            type="button"
            disabled={busy || !activityId}
            onClick={() => {
              if (!activityId) return;
              onStart(activityId, target, intention.trim());
            }}
          >
            <PlayIcon size={14} />
            Start Timer
          </button>
        )}
      </div>
    </div>
  );
}
