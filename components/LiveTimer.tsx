"use client";

import { useState } from "react";
import {
  clampTimerStart,
  formatClock,
  formatDuration,
  formatStartedAgo,
  formatTime,
  timerElapsedMs,
} from "@/lib/time";
import type { Timer } from "@/lib/types";
import { BlockShape3D } from "./BlockShape3D";
import { PauseIcon, PlayIcon } from "./Icons";
import { TimeField } from "./TimeField";

const AGO_CHIPS = [0, 5, 10, 15, 20, 30, 45, 60] as const;

function agoLabel(minutes: number) {
  if (minutes === 0) return "Just now";
  if (minutes === 60) return "1 hr ago";
  return `${minutes}m ago`;
}

function startFromAgo(minutes: number, now: Date, pausedAt?: Date | null) {
  const limit = pausedAt && pausedAt.getTime() < now.getTime() ? pausedAt : now;
  return clampTimerStart(new Date(limit.getTime() - minutes * 60_000), now, pausedAt);
}

export function LiveTimer({
  timer,
  now,
  intention,
  busy,
  open,
  onOpen,
  onClose,
  onIntention,
  onPause,
  onResume,
  onFinish,
  onDiscard,
  onStartedAt,
}: {
  timer: Timer;
  now: number;
  intention: string;
  busy: boolean;
  open: boolean;
  finishOpen?: boolean;
  onOpen: () => void;
  onClose: () => void;
  onFinishOpen?: () => void;
  onFinishClose?: () => void;
  onIntention: (value: string) => void;
  onPause: () => void;
  onResume: () => void;
  onFinish: (times: { startedAt: string; endedAt: string }) => void;
  onDiscard: () => void;
  onStartedAt: (startedAt: Date) => void;
}) {
  const [mode, setMode] = useState<"timer" | "manual">("timer");
  const [adjust, setAdjust] = useState<"start" | "duration" | null>(null);
  const [saveTried, setSaveTried] = useState(false);
  const [manualMinutes, setManualMinutes] = useState(() => Math.max(1, Math.round(timerElapsedMs(timer, now) / 60_000)));
  const paused = Boolean(timer.pausedAt);
  const elapsed = timerElapsedMs(timer, now);
  const startedAt = new Date(timer.startedAt);
  const pausedAt = timer.pausedAt ? new Date(timer.pausedAt) : null;
  const title = timer.megaTitle || timer.ticktickTitle || timer.activityName;
  const durationMs = mode === "manual" ? manualMinutes * 60_000 : elapsed;
  const tooShort = durationMs < 60_000;

  function nudgeStart(deltaMinutes: number) {
    const next = clampTimerStart(new Date(startedAt.getTime() + deltaMinutes * 60_000), new Date(now), pausedAt);
    if (next.getTime() === startedAt.getTime()) return;
    onStartedAt(next);
  }

  function nudgeDuration(deltaMinutes: number) {
    if (mode === "manual") {
      setManualMinutes((value) => Math.max(1, value + deltaMinutes));
      return;
    }
    nudgeStart(-deltaMinutes);
  }

  function enterManual() {
    setManualMinutes(Math.max(1, Math.round(elapsed / 60_000)));
    setMode("manual");
    if (!paused) onPause();
  }

  function enterTimer() {
    setMode("timer");
    if (paused) onResume();
  }

  function save() {
    if (tooShort) {
      setSaveTried(true);
      return;
    }
    if (mode === "manual") {
      const endedAt = new Date(startedAt.getTime() + manualMinutes * 60_000);
      const limit = new Date(now);
      onFinish({
        startedAt: startedAt.toISOString(),
        endedAt: (endedAt.getTime() > limit.getTime() ? limit : endedAt).toISOString(),
      });
      return;
    }
    onFinish({
      startedAt: startedAt.toISOString(),
      endedAt: (pausedAt ?? new Date(now)).toISOString(),
    });
  }

  return (
    <>
      <div className={`timer-pill${paused ? " paused" : ""}${open ? " tucked" : ""}`} id="live-timer">
        <button className="timer-pill-main" type="button" onClick={onOpen} aria-label={`Open ${title} timer`}>
          <span className="timer-pill-stone">
            <BlockShape3D shape={timer.shape} color={timer.color} size={32} building={!paused} />
          </span>
          <span className="timer-pill-copy">
            <b>{title}</b>
            <small>{paused ? "Paused" : "Timing"}</small>
          </span>
          <span className="timer-pill-clock" aria-live="polite">
            {formatClock(elapsed)}
          </span>
        </button>
        {paused ? (
          <button className="timer-pill-toggle" type="button" disabled={busy} onClick={onResume} aria-label="Resume">
            <PlayIcon size={14} />
          </button>
        ) : (
          <button className="timer-pill-toggle" type="button" disabled={busy} onClick={onPause} aria-label="Pause">
            <PauseIcon size={14} color="currentColor" />
          </button>
        )}
      </div>

      {open ? (
        <div className="live-sheet-back" role="dialog" aria-label={`${title} timer`}>
          <div className={`live-sheet${paused ? " paused" : ""}`}>
            <button className="live-sheet-handle" type="button" onClick={onClose} aria-label="Minimize timer">
              <i />
            </button>
            <div className="live-sheet-top">
              <button type="button" className="live-sheet-close" onClick={onClose}>
                Close
              </button>
              <span className="live-sheet-kicker">{mode === "manual" ? "Manual" : paused ? "Paused" : "Timing"}</span>
              <button type="button" className="live-sheet-discard" onClick={onDiscard}>
                Discard
              </button>
            </div>

            <div className="live-sheet-hero">
              <BlockShape3D shape={timer.shape} color={timer.color} size={84} building={mode === "timer" && !paused} />
              <div className="live-sheet-name">{title}</div>
            </div>

            <div className="live-sheet-clock" aria-live="polite">
              {formatClock(durationMs)}
            </div>

            {mode === "timer" ? (
              <button
                className={`live-play${paused ? " paused" : ""}`}
                type="button"
                disabled={busy}
                onClick={paused ? onResume : onPause}
                aria-label={paused ? "Resume" : "Pause"}
              >
                {paused ? <PlayIcon size={28} /> : <PauseIcon size={28} color="currentColor" />}
                <span>{paused ? "Resume" : "Pause"}</span>
              </button>
            ) : (
              <p className="live-sheet-manual-lead">Set the start and duration, then save.</p>
            )}

            <div
              className="seg compact live-mode-seg"
              style={{ ["--seg-count" as string]: 2, ["--seg-index" as string]: mode === "timer" ? 0 : 1 }}
            >
              <i className="seg-thumb" />
              <button type="button" className={mode === "timer" ? "on" : ""} onClick={enterTimer}>
                Timer
              </button>
              <button type="button" className={mode === "manual" ? "on" : ""} onClick={enterManual}>
                Manual
              </button>
            </div>

            <div className="live-edit-card">
              <button className="live-edit-row" type="button" onClick={() => setAdjust("start")}>
                <span>Start time</span>
                <b>{formatTime(startedAt)}</b>
              </button>
              <div className="live-edit-nudges">
                <button type="button" disabled={busy} onClick={() => nudgeStart(-5)}>
                  −5m
                </button>
                <button type="button" disabled={busy} onClick={() => nudgeStart(5)}>
                  +5m
                </button>
              </div>
              <button className="live-edit-row" type="button" onClick={() => setAdjust("duration")}>
                <span>Duration</span>
                <b>{formatDuration(durationMs)}</b>
              </button>
              <div className="live-edit-nudges">
                <button type="button" disabled={busy} onClick={() => nudgeDuration(-5)}>
                  −5m
                </button>
                <button type="button" disabled={busy} onClick={() => nudgeDuration(5)}>
                  +5m
                </button>
              </div>
            </div>

            <label className="intent-live live-sheet-note">
              <textarea
                rows={1}
                value={intention}
                placeholder="Add a note"
                aria-label="Add a note"
                onChange={(event) => onIntention(event.target.value.slice(0, 280))}
              />
            </label>

            {saveTried && tooShort ? <p className="live-finish-warn">A saved block needs at least one minute.</p> : null}

            <button className="live-save-btn" type="button" disabled={busy} onClick={save}>
              Save
            </button>
            <button className="live-cancel-btn" type="button" disabled={busy} onClick={onDiscard}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {adjust === "start" ? (
        <StartAdjustSheet
          startedAt={startedAt}
          now={new Date(now)}
          pausedAt={pausedAt}
          onClose={() => setAdjust(null)}
          onSave={(next) => {
            onStartedAt(next);
            setAdjust(null);
          }}
        />
      ) : null}

      {adjust === "duration" ? (
        <DurationAdjustSheet
          minutes={Math.max(1, Math.round(durationMs / 60_000))}
          onClose={() => setAdjust(null)}
          onSave={(minutes) => {
            if (mode === "manual") setManualMinutes(Math.max(1, minutes));
            else {
              const next = clampTimerStart(new Date((pausedAt ?? new Date(now)).getTime() - minutes * 60_000), new Date(now), pausedAt);
              onStartedAt(next);
            }
            setAdjust(null);
          }}
        />
      ) : null}
    </>
  );
}

export function ManualTimerSheet({
  name,
  shape,
  color,
  busy,
  defaultMinutes,
  onClose,
  onSave,
}: {
  name: string;
  shape: string;
  color: string;
  busy: boolean;
  defaultMinutes: number;
  onClose: () => void;
  onSave: (times: { startedAt: string; endedAt: string }) => void;
}) {
  const now = new Date();
  const [startedAt, setStartedAt] = useState(() => new Date(now.getTime() - defaultMinutes * 60_000));
  const [minutes, setMinutes] = useState(defaultMinutes);
  const [adjust, setAdjust] = useState<"start" | "duration" | null>(null);
  const durationMs = minutes * 60_000;
  const tooShort = minutes < 1;

  function nudgeStart(deltaMinutes: number) {
    setStartedAt((value) => clampTimerStart(new Date(value.getTime() + deltaMinutes * 60_000), new Date(), null));
  }

  return (
    <div className="live-sheet-back" role="dialog" aria-label={`Log ${name}`}>
      <div className="live-sheet">
        <button className="live-sheet-handle" type="button" onClick={onClose} aria-label="Close">
          <i />
        </button>
        <div className="live-sheet-top">
          <button type="button" className="live-sheet-close" onClick={onClose}>
            Close
          </button>
          <span className="live-sheet-kicker">Manual</span>
          <button type="button" className="live-sheet-discard" onClick={onClose}>
            Cancel
          </button>
        </div>
        <div className="live-sheet-hero">
          <BlockShape3D shape={shape} color={color} size={84} />
          <div className="live-sheet-name">{name}</div>
        </div>
        <div className="live-sheet-clock">{formatClock(durationMs)}</div>
        <p className="live-sheet-manual-lead">Log a block you already finished.</p>
        <div className="live-edit-card">
          <button className="live-edit-row" type="button" onClick={() => setAdjust("start")}>
            <span>Start time</span>
            <b>{formatTime(startedAt)}</b>
          </button>
          <div className="live-edit-nudges">
            <button type="button" onClick={() => nudgeStart(-5)}>
              −5m
            </button>
            <button type="button" onClick={() => nudgeStart(5)}>
              +5m
            </button>
          </div>
          <button className="live-edit-row" type="button" onClick={() => setAdjust("duration")}>
            <span>Duration</span>
            <b>{formatDuration(durationMs)}</b>
          </button>
          <div className="live-edit-nudges">
            <button type="button" onClick={() => setMinutes((value) => Math.max(1, value - 5))}>
              −5m
            </button>
            <button type="button" onClick={() => setMinutes((value) => value + 5)}>
              +5m
            </button>
          </div>
        </div>
        {tooShort ? <p className="live-finish-warn">A saved block needs at least one minute.</p> : null}
        <button
          className="live-save-btn"
          type="button"
          disabled={busy || tooShort}
          onClick={() =>
            onSave({
              startedAt: startedAt.toISOString(),
              endedAt: new Date(startedAt.getTime() + minutes * 60_000).toISOString(),
            })
          }
        >
          Save
        </button>
        <button className="live-cancel-btn" type="button" onClick={onClose}>
          Cancel
        </button>
      </div>
      {adjust === "start" ? (
        <StartAdjustSheet
          startedAt={startedAt}
          now={new Date()}
          pausedAt={null}
          onClose={() => setAdjust(null)}
          onSave={(next) => {
            setStartedAt(next);
            setAdjust(null);
          }}
        />
      ) : null}
      {adjust === "duration" ? (
        <DurationAdjustSheet
          minutes={minutes}
          onClose={() => setAdjust(null)}
          onSave={(next) => {
            setMinutes(Math.max(1, next));
            setAdjust(null);
          }}
        />
      ) : null}
    </div>
  );
}

function StartAdjustSheet({
  startedAt,
  now,
  pausedAt,
  onClose,
  onSave,
}: {
  startedAt: Date;
  now: Date;
  pausedAt: Date | null;
  onClose: () => void;
  onSave: (next: Date) => void;
}) {
  const [draft, setDraft] = useState(startedAt);
  const [exact, setExact] = useState(false);
  const limit = pausedAt && pausedAt.getTime() < now.getTime() ? pausedAt : now;
  const ago = Math.max(0, Math.round((limit.getTime() - draft.getTime()) / 60_000));

  return (
    <div className="wheel-back live-adjust-back" role="dialog" aria-label="Adjust start time">
      <div className="wheel-sheet live-adjust-sheet">
        <div className="wheel-head">
          <button type="button" className="wheel-cancel" onClick={onClose}>
            Cancel
          </button>
          <div className="wheel-title">When did this start?</div>
          <button type="button" className="wheel-done" onClick={() => onSave(draft)}>
            Done
          </button>
        </div>
        <p className="live-adjust-lead">{formatStartedAgo(draft, limit)}</p>
        <div className="live-ago-grid">
          {AGO_CHIPS.map((minutes) => (
            <button
              key={minutes}
              type="button"
              className={ago === minutes ? "on" : ""}
              onClick={() => setDraft(startFromAgo(minutes, now, pausedAt))}
            >
              {agoLabel(minutes)}
            </button>
          ))}
        </div>
        {exact ? (
          <div className="live-exact">
            <TimeField label="Exact start" value={draft} onChange={setDraft} max={limit} />
          </div>
        ) : (
          <button className="live-exact-toggle" type="button" onClick={() => setExact(true)}>
            Set exact time
          </button>
        )}
      </div>
    </div>
  );
}

function DurationAdjustSheet({
  minutes,
  onClose,
  onSave,
}: {
  minutes: number;
  onClose: () => void;
  onSave: (minutes: number) => void;
}) {
  const [draft, setDraft] = useState(minutes);
  return (
    <div className="wheel-back live-adjust-back" role="dialog" aria-label="Adjust duration">
      <div className="wheel-sheet live-adjust-sheet">
        <div className="wheel-head">
          <button type="button" className="wheel-cancel" onClick={onClose}>
            Cancel
          </button>
          <div className="wheel-title">How long?</div>
          <button type="button" className="wheel-done" onClick={() => onSave(draft)}>
            Done
          </button>
        </div>
        <p className="live-adjust-lead">{formatDuration(draft * 60_000)}</p>
        <div className="live-ago-grid compact">
          {[15, 30, 45, 60, 90, 120].map((value) => (
            <button key={value} type="button" className={draft === value ? "on" : ""} onClick={() => setDraft(value)}>
              {value}m
            </button>
          ))}
        </div>
        <div className="live-nudges">
          <button type="button" onClick={() => setDraft((value) => Math.max(1, value - 5))}>
            −5m
          </button>
          <button type="button" onClick={() => setDraft((value) => value + 5)}>
            +5m
          </button>
        </div>
      </div>
    </div>
  );
}
