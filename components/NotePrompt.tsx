"use client";

import { useEffect, useState } from "react";
import { BlockShape3D } from "./BlockShape3D";

export function NotePrompt({
  name,
  shape,
  color,
  initialNote,
  busy,
  error,
  onSkip,
  onSave,
}: {
  name: string;
  shape: string;
  color: string;
  initialNote: string;
  busy: boolean;
  error: string | null;
  onSkip: () => void;
  onSave: (note: string) => void;
}) {
  const [note, setNote] = useState(initialNote);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onSkip();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onSkip]);

  return (
    <div
      className="note-sheet"
      role="dialog"
      aria-label="Add a note"
      onClick={() => {
        if (!busy) onSkip();
      }}
    >
      <div className="note-sheet-card" onClick={(event) => event.stopPropagation()}>
        <div className="note-card">
          <BlockShape3D shape={shape} color={color} size={56} />
          <div>
            <div className="note-kicker">Saved</div>
            <h2>{name}</h2>
            <p>A short note, if you want one.</p>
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
        {error ? <div className="error">{error}</div> : null}
        <div className="note-actions">
          <button className="note-skip" type="button" disabled={busy} onClick={onSkip}>
            Skip
          </button>
          <button
            className="note-save"
            type="button"
            disabled={busy}
            onClick={() => onSave(note.trim())}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
