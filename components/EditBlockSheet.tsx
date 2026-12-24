"use client";

import { useRef, useState } from "react";
import { startDictation, type DictationHandle } from "@/lib/dictate";
import { durationMinutesBetween, formatDuration } from "@/lib/time";
import { isWalkActivity } from "@/lib/catalog";
import type { Activity, Block } from "@/lib/types";
import { ActivityPicker } from "./ActivityPicker";
import { ShapeCustomizer } from "./ShapeCustomizer";
import { CloseIcon, MicIcon } from "./Icons";
import { TimeField } from "./TimeField";

export function EditBlockSheet({
  block,
  activities,
  busy,
  error,
  onClose,
  onSave,
  onLook,
  onDelete,
}: {
  block: Block;
  activities: Activity[];
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (input: { activityId: string; startedAt: string; endedAt: string; intention: string; steps?: number | null }) => void;
  onLook: (activityId: string, shape: string, color: string) => void;
  onDelete: () => void;
}) {
  const [activityId, setActivityId] = useState(block.activityId);
  const [startedAt, setStartedAt] = useState(() => new Date(block.startedAt));
  const [endedAt, setEndedAt] = useState(() => new Date(block.endedAt));
  const [intention, setIntention] = useState(block.intention);
  const [steps, setSteps] = useState(block.steps == null ? "" : String(block.steps));
  const [localError, setLocalError] = useState<string | null>(null);
  const intentionRef = useRef<HTMLTextAreaElement>(null);
  const dictation = useRef<DictationHandle | null>(null);
  const [listening, setListening] = useState(false);
  const pickerActivities = activities.filter((activity) => !activity.archived || activity.id === block.activityId);
  const selected = activities.find((activity) => activity.id === activityId) ?? null;
  const valid = endedAt.getTime() > startedAt.getTime();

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
          {selected ? (
            <>
              <div className="lbl">
                <div className="a">Shape & color</div>
                <div className="b">This Good Block</div>
              </div>
              <ShapeCustomizer
                shape={selected.shape}
                color={selected.color}
                onShape={(shape) => onLook(selected.id, shape, selected.color)}
                onColor={(color) => onLook(selected.id, selected.shape, color)}
              />
            </>
          ) : null}
          <div className="lbl">
            <div className="a">When</div>
            <div className="b">Tap a time to edit</div>
          </div>
          <div className="time-card">
            <TimeField label="Start Time" value={startedAt} onChange={setStartedAt} />
            <TimeField label="End Time" value={endedAt} onChange={setEndedAt} />
            <div className="time-duration">
              Duration {valid ? formatDuration(endedAt.getTime() - startedAt.getTime()) : "—"}
              {valid ? ` · ${durationMinutesBetween(startedAt, endedAt)} min` : ""}
            </div>
          </div>
          {!valid ? <div className="error">End Time needs to be after Start Time.</div> : null}
          {isWalkActivity(block) || isWalkActivity(selected ?? {}) ? (
            <label className="field" style={{ margin: "12px 0 0" }}>
              <span>Steps, optional</span>
              <input
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="A quiet note, not a quota"
                value={steps}
                onChange={(event) => setSteps(event.target.value.replace(/[^\d]/g, "").slice(0, 6))}
              />
            </label>
          ) : null}
          <div className="lbl">
            <div className="a">Add Details</div>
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
                    setIntention((current) => (current ? `${current} ${text}` : text).slice(0, 280));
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
          {localError || error ? <div className="error">{localError || error}</div> : null}
          <button className="danger-link" type="button" onClick={onDelete}>
            Delete block
          </button>
        </div>
        <button
          className="cta"
          type="button"
          disabled={busy || !valid}
          onClick={() => {
            if (!valid) {
              setLocalError("End Time needs to be after Start Time.");
              return;
            }
            onSave({
              activityId,
              startedAt: startedAt.toISOString(),
              endedAt: endedAt.toISOString(),
              intention: intention.trim(),
              steps: steps.trim() === "" ? null : Number(steps),
            });
          }}
        >
          Save changes
        </button>
      </div>
    </div>
  );
}
