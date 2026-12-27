"use client";

import { useState } from "react";
import {
  formatClock,
  formatClockHms,
  formatSinceLast,
  formatStartLabel,
  timerElapsedMs,
} from "@/lib/time";
import type { Activity, Block, Timer } from "@/lib/types";
import { BlockShape3D } from "./BlockShape3D";
import { CloseIcon, PauseIcon, PencilIcon, PlayIcon } from "./Icons";
import { WheelTimeSheet } from "./WheelTimeSheet";

function contextLine(name: string, last: Block | null, now: Date, running: boolean, elapsedMs: number) {
  if (running) {
    const minutes = Math.max(0, Math.floor(elapsedMs / 60_000));
    if (minutes < 1) return `${name} just started`;
    if (minutes === 1) return `${name} for 1 m`;
    return `${name} for ${minutes} m`;
  }
  if (!last) return `First ${name} today`;
  const since = formatSinceLast(new Date(last.endedAt || last.startedAt), now);
  if (!since || since === "Just now" || since === "Today") return `${name} already logged today`;
  return `Last ${name} was ${since}`;
}

export function LiveTimer({
  timer,
  now,
  intention,
  busy,
  open,
  lastBlock,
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
  lastBlock: Block | null;
  onOpen: () => void;
  onClose: () => void;
  onIntention: (value: string) => void;
  onPause: () => void;
  onResume: () => void;
  onFinish: (times: { startedAt: string; endedAt: string }) => void;
  onDiscard: () => void;
  onStartedAt: (startedAt: Date) => void;
}) {
  const paused = Boolean(timer.pausedAt);
  const elapsed = timerElapsedMs(timer, now);
  const startedAt = new Date(timer.startedAt);
  const pausedAt = timer.pausedAt ? new Date(timer.pausedAt) : null;
  const title = timer.megaTitle || timer.ticktickTitle || timer.activityName;
  const [endOverride, setEndOverride] = useState<Date | null>(null);
  const endedAt = endOverride ?? pausedAt ?? new Date(now);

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
        <TimerScreen
          title={title}
          shape={timer.shape}
          color={timer.color}
          now={now}
          busy={busy}
          running
          paused={paused}
          startedAt={startedAt}
          endedAt={paused || endOverride ? endedAt : null}
          elapsedMs={elapsed}
          lastBlock={lastBlock}
          intention={intention}
          onClose={onClose}
          onStart={() => undefined}
          onPause={onPause}
          onResume={onResume}
          onReset={onDiscard}
          onIntention={onIntention}
          onStartedAt={onStartedAt}
          onEndedAt={(next) => {
            setEndOverride(next);
            if (!paused) onPause();
          }}
          onSave={(times) => onFinish(times)}
        />
      ) : null}
    </>
  );
}

export function SetupTimerScreen({
  activity,
  now,
  busy,
  lastBlock,
  onClose,
  onStart,
  onSave,
}: {
  activity: Activity;
  now: number;
  busy: boolean;
  lastBlock: Block | null;
  onClose: () => void;
  onStart: (intention: string) => void;
  onSave: (times: { startedAt: string; endedAt: string; intention: string }) => void;
}) {
  const [startedAt, setStartedAt] = useState<Date | null>(null);
  const [endedAt, setEndedAt] = useState<Date | null>(null);
  const [intention, setIntention] = useState("");
  const durationMs =
    startedAt && endedAt ? Math.max(0, endedAt.getTime() - startedAt.getTime()) : 0;

  return (
    <TimerScreen
      title={activity.shortName || activity.name}
      shape={activity.shape}
      color={activity.color}
      now={now}
      busy={busy}
      running={false}
      paused={false}
      startedAt={startedAt}
      endedAt={endedAt}
      elapsedMs={durationMs}
      lastBlock={lastBlock}
      intention={intention}
      onClose={onClose}
      onStart={() => onStart(intention)}
      onPause={() => undefined}
      onResume={() => undefined}
      onReset={() => {
        setStartedAt(null);
        setEndedAt(null);
        setIntention("");
      }}
      onIntention={setIntention}
      onStartedAt={setStartedAt}
      onEndedAt={setEndedAt}
      onSave={(times) => onSave({ ...times, intention })}
    />
  );
}

function TimerScreen({
  title,
  shape,
  color,
  now,
  busy,
  running,
  paused,
  startedAt,
  endedAt,
  elapsedMs,
  lastBlock,
  intention,
  onClose,
  onStart,
  onPause,
  onResume,
  onReset,
  onIntention,
  onStartedAt,
  onEndedAt,
  onSave,
}: {
  title: string;
  shape: string;
  color: string;
  now: number;
  busy: boolean;
  running: boolean;
  paused: boolean;
  startedAt: Date | null;
  endedAt: Date | null;
  elapsedMs: number;
  lastBlock: Block | null;
  intention: string;
  onClose: () => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
  onIntention: (value: string) => void;
  onStartedAt: (startedAt: Date) => void;
  onEndedAt: (endedAt: Date) => void;
  onSave: (times: { startedAt: string; endedAt: string }) => void;
}) {
  const [picker, setPicker] = useState<"start" | "end" | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(Boolean(intention));
  const clock = formatClockHms(elapsedMs);
  const manualReady = Boolean(startedAt && endedAt && endedAt.getTime() - startedAt.getTime() >= 60_000);
  const liveReady = running && elapsedMs >= 60_000;
  const canSave = manualReady || liveReady;
  const showClock = running || Boolean(startedAt && endedAt);
  const action = !running ? "start" : paused ? "resume" : "pause";

  function save() {
    if (!canSave || !startedAt) return;
    const end = endedAt ?? new Date(now);
    onSave({ startedAt: startedAt.toISOString(), endedAt: end.toISOString() });
  }

  return (
    <div className="timer-screen" role="dialog" aria-label={`${title} timer`}>
      <div className="timer-screen-head">
        <button className="timer-screen-close" type="button" onClick={onClose} aria-label={running ? "Minimize timer" : "Close"}>
          <CloseIcon size={18} />
        </button>
        <div className="timer-screen-title">
          <BlockShape3D shape={shape} color={color} size={28} building={running && !paused} />
          <span>{title}</span>
        </div>
        <span className="timer-screen-close" aria-hidden="true" />
      </div>

      <button className="timer-time-row" type="button" onClick={() => setPicker("start")}>
        <span>Start Time</span>
        <b>{startedAt ? formatStartLabel(startedAt, new Date(now)) : "Set time"}</b>
      </button>
      <button className="timer-time-row" type="button" onClick={() => setPicker("end")}>
        <span>End Time</span>
        <b>{running && !paused && !endedAt ? "Running…" : endedAt ? formatStartLabel(endedAt, new Date(now)) : "Set time"}</b>
      </button>

      <div className="timer-screen-stage">
        {showClock ? (
          <div className="timer-hms" aria-live="polite">
            <div>
              <b>{clock.hours}</b>
              <span>Hours</span>
            </div>
            <i>:</i>
            <div>
              <b>{clock.minutes}</b>
              <span>Min</span>
            </div>
            <i>:</i>
            <div>
              <b>{clock.seconds}</b>
              <span>Sec</span>
            </div>
          </div>
        ) : (
          <p className="timer-context">{contextLine(title, lastBlock, new Date(now), false, 0)}</p>
        )}

        <button
          className="timer-orb"
          type="button"
          disabled={busy}
          onClick={() => {
            if (action === "start") onStart();
            else if (action === "resume") onResume();
            else onPause();
          }}
          aria-label={action === "start" ? "Start" : action === "resume" ? "Resume" : "Pause"}
        >
          <span className="timer-orb-ring" />
          <span className="timer-orb-core">
            {action === "pause" ? <PauseIcon size={28} color="currentColor" /> : <PlayIcon size={28} />}
            <em>{action === "start" ? "Start" : action === "resume" ? "Resume" : "Pause"}</em>
          </span>
        </button>

        {running || startedAt || endedAt ? (
          <div className="timer-secondary">
            <button type="button" onClick={onReset}>
              Reset
            </button>
            <button type="button" onClick={() => setDetailsOpen((value) => !value)}>
              <PencilIcon size={14} />
              Add Details
            </button>
          </div>
        ) : null}

        {detailsOpen ? (
          <label className="timer-details">
            <textarea
              rows={2}
              value={intention}
              placeholder="Add a note"
              aria-label="Add Details"
              onChange={(event) => onIntention(event.target.value.slice(0, 280))}
            />
          </label>
        ) : null}
      </div>

      <button className={`timer-save${canSave ? " on" : ""}`} type="button" disabled={busy || !canSave} onClick={save}>
        Save
      </button>

      {picker ? (
        <WheelTimeSheet
          title={picker === "start" ? "Start time" : "End time"}
          value={picker === "start" ? startedAt ?? new Date(now) : endedAt ?? new Date(now)}
          max={new Date(now)}
          onClose={() => setPicker(null)}
          onSave={(next) => {
            if (picker === "start") onStartedAt(next);
            else onEndedAt(next);
            setPicker(null);
          }}
        />
      ) : null}
    </div>
  );
}
