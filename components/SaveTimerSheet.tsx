"use client";

import { useState } from "react";
import { CATEGORY_BY_ID } from "@/lib/catalog";
import { durationMinutesBetween, formatDuration } from "@/lib/time";
import type { Timer } from "@/lib/types";
import { BlockShape3D } from "./BlockShape3D";
import { CloseIcon } from "./Icons";
import { TimeField } from "./TimeField";

export function SaveTimerSheet({
  timer,
  intention,
  busy,
  error,
  onClose,
  onSave,
}: {
  timer: Timer;
  intention: string;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (input: { startedAt: string; endedAt: string; intention: string }) => void;
}) {
  const [startedAt, setStartedAt] = useState(() => new Date(timer.startedAt));
  const [endedAt, setEndedAt] = useState(() => new Date());
  const [note, setNote] = useState(intention);
  const [localError, setLocalError] = useState<string | null>(null);
  const color = CATEGORY_BY_ID[timer.category];
  const valid = endedAt.getTime() > startedAt.getTime();
  const durationMs = Math.max(0, endedAt.getTime() - startedAt.getTime() - (timer.accumulatedPauseMs || 0));

  return (
    <div className="sheet" role="dialog" aria-label="Save block">
      <div className="sheet-inner">
        <div className="nav">
          <button className="ghost" type="button" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
          <div className="ti">Save block</div>
          <div className="ghost" />
        </div>
        <div className="sheet-scroll">
          <div className="save-hero" style={{ ["--hero" as string]: color.tint, color: color.ink }}>
            <BlockShape3D shape={timer.shape} color={timer.color} size={40} />
            <div>
              <div className="nm">{timer.activityName}</div>
              <div className="sub">{valid ? formatDuration(durationMs) : "Check the times"}</div>
            </div>
          </div>
          <div className="time-card">
            <TimeField label="Start Time" value={startedAt} onChange={setStartedAt} max={endedAt} />
            <TimeField label="End Time" value={endedAt} onChange={setEndedAt} max={new Date()} />
            <div className="time-duration">
              Duration {valid ? `${durationMinutesBetween(startedAt, endedAt)} min` : "—"}
            </div>
          </div>
          <div className="lbl">
            <div className="a">Add Details</div>
            <div className="b">Optional note</div>
          </div>
          <div className="intent-box">
            <textarea
              rows={2}
              value={note}
              placeholder="What was this block for?"
              aria-label="Details"
              onChange={(event) => setNote(event.target.value.slice(0, 280))}
            />
          </div>
          {!valid ? <div className="error">End Time needs to be after Start Time.</div> : null}
          {localError || error ? <div className="error">{localError || error}</div> : null}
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
              startedAt: startedAt.toISOString(),
              endedAt: endedAt.toISOString(),
              intention: note.trim(),
            });
          }}
        >
          Save Block
        </button>
      </div>
    </div>
  );
}
