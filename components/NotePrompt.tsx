"use client";

import { useEffect, useState } from "react";
import { BlockShape3D } from "./BlockShape3D";

export function NotePrompt({
  name,
  shape,
  color,
  initialNote,
  ticktickTitle,
  busy,
  error,
  onSkip,
  onSave,
  onCheckOff,
  onAdjustTimes,
}: {
  name: string;
  shape: string;
  color: string;
  initialNote: string;
  ticktickTitle?: string | null;
  busy: boolean;
  error: string | null;
  onSkip: (checkOff: boolean) => void;
  onSave: (note: string, checkOff: boolean) => void;
  onCheckOff?: (checkOff: boolean) => void;
  onAdjustTimes?: () => void;
}) {
  const [note, setNote] = useState(initialNote);
  const [completeTickTick, setCompleteTickTick] = useState(Boolean(ticktickTitle));

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onSkip(completeTickTick);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, completeTickTick, onSkip]);

  return (
    <div
      className="note-sheet"
      role="dialog"
      aria-label="Add a note"
      onClick={() => {
        if (!busy) onSkip(completeTickTick);
      }}
    >
      <div className="note-sheet-card" onClick={(event) => event.stopPropagation()}>
        <div className="note-card">
          <BlockShape3D shape={shape} color={color} size={56} />
          <div>
            <div className="note-kicker">Saved</div>
            <h2>{ticktickTitle || name}</h2>
            <p>{ticktickTitle ? `${name} · a short note, if you want one.` : "A short note, if you want one."}</p>
          </div>
        </div>
        <label className="note-line">
          <span className="sr-only">Note</span>
          <input
            value={note}
            maxLength={140}
            placeholder="One line, optional"
            aria-label="Note"
            onChange={(event) => setNote(event.target.value.slice(0, 140))}
          />
        </label>
        {ticktickTitle ? (
          <label className="ticktick-check">
            <input
              type="checkbox"
              checked={completeTickTick}
              onChange={(event) => {
                setCompleteTickTick(event.target.checked);
                onCheckOff?.(event.target.checked);
              }}
            />
            <span>Check off in TickTick</span>
          </label>
        ) : null}
        {error ? <div className="error">{error}</div> : null}
        {onAdjustTimes ? (
          <button className="note-adjust" type="button" disabled={busy} onClick={onAdjustTimes}>
            Forgot to start or stop? Adjust times
          </button>
        ) : null}
        <div className="note-actions">
          <button className="note-skip" type="button" disabled={busy} onClick={() => onSkip(completeTickTick)}>
            Skip
          </button>
          <button
            className="note-save"
            type="button"
            disabled={busy}
            onClick={() => onSave(note.trim(), completeTickTick)}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
