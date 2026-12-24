"use client";

import { useRef, useState } from "react";
import { startDictation } from "@/lib/dictate";
import { combineLocal, toDateInput, toTimeInput } from "@/lib/time";
import type { Activity, Block } from "@/lib/types";
import { ActivityPicker } from "./ActivityPicker";
import { CloseIcon, MicIcon } from "./Icons";

export function EditBlockSheet({
  block,
  activities,
  busy,
  error,
  onClose,
  onSave,
  onDelete,
}: {
  block: Block;
  activities: Activity[];
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (input: { activityId: string; startedAt: string; endedAt: string; intention: string }) => void;
  onDelete: () => void;
}) {
  const start = new Date(block.startedAt);
  const end = new Date(block.endedAt);
  const [activityId, setActivityId] = useState(block.activityId);
  const [date, setDate] = useState(toDateInput(start));
  const [startTime, setStartTime] = useState(toTimeInput(start));
  const [endTime, setEndTime] = useState(toTimeInput(end));
  const [intention, setIntention] = useState(block.intention);
  const [localError, setLocalError] = useState<string | null>(null);
  const intentionRef = useRef<HTMLTextAreaElement>(null);
  const pickerActivities = activities.filter((activity) => !activity.archived || activity.id === block.activityId);

  function span() {
    const started = combineLocal(date, startTime);
    let ended = combineLocal(date, endTime);
    if (!started || !ended) return null;
    if (ended.getTime() <= started.getTime()) ended = new Date(ended.getTime() + 24 * 60 * 60_000);
    return { started, ended };
  }

  return (
    <div className="sheet" role="dialog" aria-label="Edit block">
      <div className="sheet-inner">
        <div className="nav">
          <button className="ghost" type="button" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
          <div className="ti">Edit block</div>
          <div className="ghost" />
        </div>
        <div className="sheet-scroll">
          <div className="lbl">
            <div className="a">Activity</div>
            <div className="b">Pick one</div>
          </div>
          <ActivityPicker activities={pickerActivities} selectedId={activityId} onSelect={setActivityId} />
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
            <div className="a">Intention</div>
            <div className="b">Dictate with FluidVoice</div>
          </div>
          <div className="intent-box">
            <textarea
              ref={intentionRef}
              rows={2}
              value={intention}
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
          <button className="danger-link" type="button" onClick={onDelete}>
            Delete block
          </button>
        </div>
        <button
          className="cta"
          type="button"
          disabled={busy}
          onClick={() => {
            const next = span();
            if (!next) {
              setLocalError("Check the date and times.");
              return;
            }
            onSave({
              activityId,
              startedAt: next.started.toISOString(),
              endedAt: next.ended.toISOString(),
              intention: intention.trim(),
            });
          }}
        >
          Save changes
        </button>
      </div>
    </div>
  );
}
