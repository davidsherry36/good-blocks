"use client";

import { useState } from "react";

export function WalkPrompt({
  busy,
  onEnableSync,
  onSaveSteps,
  onDismiss,
}: {
  busy: boolean;
  onEnableSync: () => void;
  onSaveSteps: (steps: number) => void;
  onDismiss: () => void;
}) {
  const [entering, setEntering] = useState(false);
  const [steps, setSteps] = useState("");
  const parsed = Number(steps);
  const valid = Number.isInteger(parsed) && parsed >= 0 && parsed <= 200_000;

  return (
    <div className="walk-prompt" role="dialog" aria-label="Walk steps">
      <div className="walk-prompt-card">
        <h2>Want to auto-track your steps for this walk?</h2>
        <p>Optional. A quiet note of how far you went, never a quota.</p>
        {entering ? (
          <label className="field">
            <span>Steps</span>
            <input
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="4280"
              value={steps}
              onChange={(event) => setSteps(event.target.value.replace(/[^\d]/g, "").slice(0, 6))}
            />
          </label>
        ) : null}
        <div className="walk-prompt-actions">
          {entering ? (
            <button className="pill-btn lime" type="button" disabled={busy || !valid} onClick={() => onSaveSteps(parsed)}>
              Save steps
            </button>
          ) : (
            <>
              <button className="pill-btn lime" type="button" disabled={busy} onClick={onEnableSync}>
                Enable Apple Health sync
              </button>
              <button className="pill-btn" type="button" disabled={busy} onClick={() => setEntering(true)}>
                Enter steps now
              </button>
            </>
          )}
          <button className="pill-btn quiet" type="button" disabled={busy} onClick={onDismiss}>
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}
