"use client";

import { useEffect, useRef, useState } from "react";
import {
  clampTimerStart,
  formatClock,
  formatClockHms,
  formatStartedAgo,
  formatTime,
  timerElapsedMs,
} from "@/lib/time";
import type { Timer } from "@/lib/types";
import { BlockShape3D } from "./BlockShape3D";
import { PauseIcon, PlayIcon } from "./Icons";
import { TimeField } from "./TimeField";

const AGO_CHIPS = [0, 5, 10, 15, 20, 30, 45, 60] as const;
const END_AGO_CHIPS = [0, 5, 10, 15, 30] as const;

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
  finishOpen,
  onOpen,
  onClose,
  onFinishOpen,
  onFinishClose,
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
  finishOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onFinishOpen: () => void;
  onFinishClose: () => void;
  onIntention: (value: string) => void;
  onPause: () => void;
  onResume: () => void;
  onFinish: (times: { startedAt: string; endedAt: string }) => void;
  onDiscard: () => void;
  onStartedAt: (startedAt: Date) => void;
}) {
  const [adjust, setAdjust] = useState<"start" | null>(null);
  const showFinish = finishOpen;
  const paused = Boolean(timer.pausedAt);
  const elapsed = timerElapsedMs(timer, now);
  const clock = formatClockHms(elapsed);
  const startedAt = new Date(timer.startedAt);
  const pausedAt = timer.pausedAt ? new Date(timer.pausedAt) : null;
  const title = timer.megaTitle || timer.ticktickTitle || timer.activityName;
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const node = area.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${node.scrollHeight}px`;
  }, [intention, open]);

  function nudgeStart(deltaMinutes: number) {
    const next = clampTimerStart(new Date(startedAt.getTime() + deltaMinutes * 60_000), new Date(now), pausedAt);
    if (next.getTime() === startedAt.getTime()) return;
    onStartedAt(next);
  }

  return (
    <>
      <div className={`live-dock${paused ? " paused" : ""}${open ? " tucked" : ""}`} id="live-timer">
        <button className="live-dock-main" type="button" onClick={onOpen} aria-label={`Open ${title} timer`}>
          <span className="live-dock-stone">
            <BlockShape3D shape={timer.shape} color={timer.color} size={36} building={!paused} />
          </span>
          <span className="live-dock-copy">
            <b>{title}</b>
            <small>{paused ? "Paused" : "Logging now"} · {formatStartedAgo(startedAt, new Date(now)).replace(/^Started /, "")}</small>
          </span>
          <span className="live-dock-clock" aria-live="polite">{formatClock(elapsed)}</span>
        </button>
        <div className="live-dock-time">
          <button type="button" disabled={busy} onClick={() => nudgeStart(-5)} aria-label="Started 5 minutes earlier">
            −5m
          </button>
          <button className="live-dock-started" type="button" onClick={() => setAdjust("start")}>
            {formatStartedAgo(startedAt, new Date(now))}
          </button>
          <button type="button" disabled={busy} onClick={() => nudgeStart(5)} aria-label="Started 5 minutes later">
            +5m
          </button>
        </div>
        <div className="live-dock-actions">
          {paused ? (
            <button className="live-dock-pause" type="button" disabled={busy} onClick={onResume}>
              Resume
            </button>
          ) : (
            <button className="live-dock-pause" type="button" disabled={busy} onClick={onPause}>
              Pause
            </button>
          )}
          <button className="live-dock-finish" type="button" disabled={busy} onClick={onFinishOpen}>
            Finish
          </button>
        </div>
      </div>

      {open ? (
        <div className="live-drawer-back" role="dialog" aria-label={`${title} timer`}>
          <div className={`live-drawer${paused ? " paused" : ""}`}>
            <div className="live-drawer-head">
              <button type="button" className="live-drawer-close" onClick={onClose}>
                Close
              </button>
              <div className="live-drawer-kicker">{paused ? "Paused" : "Logging now"}</div>
              <button type="button" className="live-drawer-discard" onClick={onDiscard}>
                Discard
              </button>
            </div>

            <div className="live-drawer-hero">
              <BlockShape3D shape={timer.shape} color={timer.color} size={88} building={!paused} />
              <div className="live-drawer-name">{title}</div>
              {timer.megaTitle || timer.ticktickTitle ? <div className="live-drawer-sub">{timer.activityName}</div> : null}
            </div>

            <div className="live-drawer-clock" aria-live="polite">
              <b>{clock.hours}</b>
              <i>:</i>
              <b>{clock.minutes}</b>
              <i>:</i>
              <b>{clock.seconds}</b>
            </div>

            <button className="live-started" type="button" onClick={() => setAdjust("start")}>
              <span>{formatStartedAgo(startedAt, new Date(now))}</span>
              <small>{formatTime(startedAt)} · tap to adjust</small>
            </button>

            <div className="live-nudges" role="group" aria-label="Adjust start time">
              <button type="button" disabled={busy} onClick={() => nudgeStart(-5)}>
                −5m
              </button>
              <button type="button" disabled={busy} onClick={() => nudgeStart(-1)}>
                −1m
              </button>
              <button type="button" disabled={busy} onClick={() => nudgeStart(1)}>
                +1m
              </button>
              <button type="button" disabled={busy} onClick={() => nudgeStart(5)}>
                +5m
              </button>
            </div>
            <label className="intent-live live-drawer-note">
              <textarea
                ref={area}
                rows={1}
                value={intention}
                placeholder="Add Details"
                aria-label="Add Details"
                onChange={(event) => onIntention(event.target.value.slice(0, 280))}
              />
            </label>

            <div className="live-drawer-actions">
              {paused ? (
                <button className="live-pause-btn" type="button" disabled={busy} onClick={onResume}>
                  <PlayIcon size={16} />
                  Resume
                </button>
              ) : (
                <button className="live-pause-btn" type="button" disabled={busy} onClick={onPause}>
                  <PauseIcon size={16} color="currentColor" />
                  Pause
                </button>
              )}
              <button className="live-finish-btn" type="button" disabled={busy} onClick={onFinishOpen}>
                Finish & Save
              </button>
            </div>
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

      {showFinish ? (
        <FinishSheet
          timer={timer}
          now={new Date(now)}
          busy={busy}
          onClose={onFinishClose}
          onDiscard={() => {
            onFinishClose();
            onDiscard();
          }}
          onSave={(times) => {
            onFinishClose();
            onClose();
            onFinish(times);
          }}
        />
      ) : null}
    </>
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

  function setAgo(minutes: number) {
    setDraft(startFromAgo(minutes, now, pausedAt));
  }

  function nudge(deltaMinutes: number) {
    setDraft(clampTimerStart(new Date(draft.getTime() + deltaMinutes * 60_000), now, pausedAt));
  }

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
              onClick={() => setAgo(minutes)}
            >
              {agoLabel(minutes)}
            </button>
          ))}
        </div>
        <div className="live-nudges">
          <button type="button" onClick={() => nudge(-5)}>
            −5m
          </button>
          <button type="button" onClick={() => nudge(-1)}>
            −1m
          </button>
          <button type="button" onClick={() => nudge(1)}>
            +1m
          </button>
          <button type="button" onClick={() => nudge(5)}>
            +5m
          </button>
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

function FinishSheet({
  timer,
  now,
  busy,
  onClose,
  onDiscard,
  onSave,
}: {
  timer: Timer;
  now: Date;
  busy: boolean;
  onClose: () => void;
  onDiscard: () => void;
  onSave: (times: { startedAt: string; endedAt: string }) => void;
}) {
  const pausedAt = timer.pausedAt ? new Date(timer.pausedAt) : null;
  const defaultEnd = pausedAt && pausedAt.getTime() < now.getTime() ? pausedAt : now;
  const [startedAt, setStartedAt] = useState(() => new Date(timer.startedAt));
  const [endedAt, setEndedAt] = useState(defaultEnd);
  const [editing, setEditing] = useState<"start" | "end" | null>(null);
  const durationMs = Math.max(0, endedAt.getTime() - startedAt.getTime());
  const tooShort = endedAt.getTime() - startedAt.getTime() < 60_000;
  const title = timer.megaTitle || timer.ticktickTitle || timer.activityName;

  function nudgeDuration(deltaMinutes: number) {
    const nextStart = clampTimerStart(new Date(startedAt.getTime() - deltaMinutes * 60_000), endedAt, null);
    setStartedAt(nextStart);
  }

  function setEndAgo(minutes: number) {
    const next = new Date(now.getTime() - minutes * 60_000);
    if (next.getTime() <= startedAt.getTime()) return;
    setEndedAt(next);
  }

  return (
    <div className="wheel-back live-adjust-back" role="dialog" aria-label="Finish block">
      <div className="wheel-sheet live-adjust-sheet">
        <div className="wheel-head">
          <button type="button" className="wheel-cancel" onClick={onClose}>
            Keep timing
          </button>
          <div className="wheel-title">Finish {title}</div>
          <span className="wheel-done" />
        </div>
        <div className="live-finish-dur">{formatClock(durationMs)}</div>
        <p className="live-adjust-lead">Forgot to start or stop? Adjust the times before saving.</p>

        <button className="live-started" type="button" onClick={() => setEditing("start")}>
          <span>{formatStartedAgo(startedAt, endedAt)}</span>
          <small>Started {formatTime(startedAt)} · tap to adjust</small>
        </button>
        <button className="live-started" type="button" onClick={() => setEditing("end")}>
          <span>{endedAt.getTime() >= now.getTime() - 45_000 ? "Ended just now" : `Ended ${formatTime(endedAt)}`}</span>
          <small>Tap if you forgot to stop</small>
        </button>

        <div className="live-nudges" role="group" aria-label="Adjust duration">
          <button type="button" onClick={() => nudgeDuration(-5)}>
            −5m
          </button>
          <button type="button" onClick={() => nudgeDuration(5)}>
            +5m
          </button>
        </div>

        <div className="live-ago-grid compact">
          {END_AGO_CHIPS.map((minutes) => (
            <button key={minutes} type="button" onClick={() => setEndAgo(minutes)}>
              {minutes === 0 ? "Ended now" : `Ended ${minutes}m ago`}
            </button>
          ))}
        </div>

        {tooShort ? <p className="live-finish-warn">A saved block needs at least one minute.</p> : null}

        <div className="live-drawer-actions">
          <button className="live-pause-btn" type="button" disabled={busy} onClick={onDiscard}>
            Discard
          </button>
          <button
            className="live-finish-btn"
            type="button"
            disabled={busy || tooShort}
            onClick={() => onSave({ startedAt: startedAt.toISOString(), endedAt: endedAt.toISOString() })}
          >
            Save block
          </button>
        </div>
      </div>

      {editing === "start" ? (
        <StartAdjustSheet
          startedAt={startedAt}
          now={endedAt}
          pausedAt={null}
          onClose={() => setEditing(null)}
          onSave={(next) => {
            setStartedAt(next);
            setEditing(null);
          }}
        />
      ) : null}

      {editing === "end" ? (
        <EndAdjustSheet
          endedAt={endedAt}
          startedAt={startedAt}
          now={now}
          onClose={() => setEditing(null)}
          onSave={(next) => {
            setEndedAt(next);
            setEditing(null);
          }}
        />
      ) : null}
    </div>
  );
}

function EndAdjustSheet({
  endedAt,
  startedAt,
  now,
  onClose,
  onSave,
}: {
  endedAt: Date;
  startedAt: Date;
  now: Date;
  onClose: () => void;
  onSave: (next: Date) => void;
}) {
  const [draft, setDraft] = useState(endedAt);
  const [exact, setExact] = useState(false);

  function setAgo(minutes: number) {
    const next = new Date(now.getTime() - minutes * 60_000);
    if (next.getTime() <= startedAt.getTime()) return;
    setDraft(next);
  }

  function nudge(deltaMinutes: number) {
    const next = new Date(draft.getTime() + deltaMinutes * 60_000);
    if (next.getTime() <= startedAt.getTime()) return;
    if (next.getTime() > now.getTime()) {
      setDraft(now);
      return;
    }
    setDraft(next);
  }

  return (
    <div className="wheel-back live-adjust-back nested" role="dialog" aria-label="Adjust end time">
      <div className="wheel-sheet live-adjust-sheet">
        <div className="wheel-head">
          <button type="button" className="wheel-cancel" onClick={onClose}>
            Cancel
          </button>
          <div className="wheel-title">When did this end?</div>
          <button type="button" className="wheel-done" onClick={() => onSave(draft)}>
            Done
          </button>
        </div>
        <p className="live-adjust-lead">
          {draft.getTime() >= now.getTime() - 45_000 ? "Ended just now" : `Ended at ${formatTime(draft)}`}
        </p>
        <div className="live-ago-grid compact">
          {END_AGO_CHIPS.map((minutes) => (
            <button key={minutes} type="button" onClick={() => setAgo(minutes)}>
              {minutes === 0 ? "Just now" : `${minutes}m ago`}
            </button>
          ))}
        </div>
        <div className="live-nudges">
          <button type="button" onClick={() => nudge(-5)}>
            −5m
          </button>
          <button type="button" onClick={() => nudge(5)}>
            +5m
          </button>
        </div>
        {exact ? (
          <div className="live-exact">
            <TimeField label="Exact end" value={draft} onChange={setDraft} max={now} />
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
