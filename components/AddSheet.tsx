"use client";

import { useMemo, useRef, useState } from "react";
import { CATEGORY_BY_ID, TARGETS } from "@/lib/catalog";
import { startDictation } from "@/lib/dictate";
import { combineLocal, toDateInput, toTimeInput } from "@/lib/time";
import type { Activity, TargetMinutes } from "@/lib/types";
import { ActivityPicker } from "./ActivityPicker";
import { ClockIcon, CloseIcon, MicIcon, PencilIcon, PlayIcon } from "./Icons";

export function AddSheet({
  activities,
  busy,
  error,
  onClose,
  onStart,
  onSaveManual,
}: {
  activities: Activity[];
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onStart: (activityId: string, target: TargetMinutes, intention: string) => void;
  onSaveManual: (input: { activityId: string; startedAt: string; endedAt: string; intention: string }) => void;
}) {
  const [mode, setMode] = useState<"timer" | "manual">("timer");
  const [activityId, setActivityId] = useState<string | null>(null);
  const [target, setTarget] = useState<TargetMinutes>(45);
  const [intention, setIntention] = useState("");
  const now = useMemo(() => new Date(), []);
  const [date, setDate] = useState(toDateInput(now));
  const [startTime, setStartTime] = useState(toTimeInput(new Date(now.getTime() - 45 * 60_000)));
  const [endTime, setEndTime] = useState(toTimeInput(now));
  const [localError, setLocalError] = useState<string | null>(null);
  const intentionRef = useRef<HTMLTextAreaElement>(null);
  const selected = activities.find((activity) => activity.id === activityId) ?? null;
  const accent = selected ? CATEGORY_BY_ID[selected.category].color : "#F2B632";
  const visibleCount = activities.filter((activity) => !activity.archived).length;

  function applyDuration(minutes: number) {
    const start = combineLocal(date, startTime);
    if (!start) return;
    const end = new Date(start.getTime() + minutes * 60_000);
    setEndTime(toTimeInput(end));
    if (end.getDate() !== start.getDate()) {
      setLocalError("This block ends the next day.");
    } else {
      setLocalError(null);
    }
  }

  function manualSpan(): { start: Date; end: Date } | null {
    const start = combineLocal(date, startTime);
    let end = combineLocal(date, endTime);
    if (!start || !end) return null;
    if (end.getTime() <= start.getTime()) end = new Date(end.getTime() + 24 * 60 * 60_000);
    return { start, end };
  }

  const span = mode === "manual" ? manualSpan() : null;
  const overnight = Boolean(span && span.end.getDate() !== span.start.getDate());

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
        <div className="seg">
          <button type="button" className={mode === "timer" ? "on" : ""} onClick={() => setMode("timer")}>
            <ClockIcon />
            Timer
          </button>
          <button type="button" className={mode === "manual" ? "on" : ""} onClick={() => setMode("manual")}>
            <PencilIcon />
            Manual
          </button>
        </div>
        <div className="sheet-scroll">
          <div className="lbl">
            <div className="a">Activity</div>
            <div className="b">All {visibleCount} · pick one</div>
          </div>
          <ActivityPicker activities={activities} selectedId={activityId} onSelect={setActivityId} />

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
                <div className="b">Date and times</div>
              </div>
              <div className="fields">
                <label className="field">
                  <span>Date</span>
                  <input type="date" value={date} max={toDateInput(new Date())} onChange={(event) => setDate(event.target.value)} />
                </label>
                <div className="field-row">
                  <label className="field">
                    <span>Start</span>
                    <input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} />
                  </label>
                  <label className="field">
                    <span>End</span>
                    <input type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} />
                  </label>
                </div>
              </div>
              <div className="lbl">
                <div className="a">Quick length</div>
                <div className="b">Sets the end time</div>
              </div>
              <div className="durs">
                {[30, 45, 60].map((minutes) => (
                  <button key={minutes} type="button" onClick={() => applyDuration(minutes)}>
                    {minutes}m
                  </button>
                ))}
              </div>
              {overnight ? <p className="hint">Ends the next day.</p> : null}
            </>
          )}

          <div className="lbl">
            <div className="a">Intention</div>
            <div className="b">Dictate with FluidVoice</div>
          </div>
          <div className="intent-box">
            <textarea
              ref={intentionRef}
              rows={2}
              value={intention}
              placeholder="What are you setting out to do?"
              aria-label="Intention"
              onChange={(event) => setIntention(event.target.value.slice(0, 280))}
            />
            <button
              className="mic"
              type="button"
              aria-label="Dictate intention"
              onClick={() =>
                startDictation(
                  (text) => setIntention((current) => (current ? `${current} ${text}` : text).slice(0, 280)),
                  () => intentionRef.current?.focus(),
                )
              }
            >
              <MicIcon />
            </button>
          </div>
          {localError || error ? <div className="error">{localError || error}</div> : null}
        </div>
        <button
          className="cta"
          type="button"
          disabled={busy || !activityId}
          onClick={() => {
            if (!activityId) return;
            if (mode === "timer") {
              onStart(activityId, target, intention.trim());
              return;
            }
            const next = manualSpan();
            if (!next) {
              setLocalError("Check the date and times.");
              return;
            }
            onSaveManual({
              activityId,
              startedAt: next.start.toISOString(),
              endedAt: next.end.toISOString(),
              intention: intention.trim(),
            });
          }}
        >
          {mode === "timer" ? <PlayIcon size={14} /> : null}
          {mode === "timer" ? "Start Timer" : "Save Block"}
        </button>
      </div>
    </div>
  );
}
