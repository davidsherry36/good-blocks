"use client";

import { useEffect, useRef } from "react";
import { CATEGORY_BY_ID, defaultMinutesFor } from "@/lib/catalog";
import {
  formatBannerDate,
  formatClock,
  formatClockHms,
  formatDuration,
  sameDay,
  tileLastLabel,
  timerElapsedMs,
  blockDurationMs,
} from "@/lib/time";
import type { Activity, AppState, Timer } from "@/lib/types";
import { ActivityIcon, GearIcon, PauseIcon, PlayIcon, PlusIcon, StopIcon } from "./Icons";
import { QuickLog } from "./QuickLog";
import { TimeField } from "./TimeField";

export function HomeView({
  state,
  now,
  intention,
  busy,
  onIntention,
  onOpenMenu,
  onEditPins,
  onOpenAdd,
  onStart,
  onPause,
  onResume,
  onStop,
  onDiscard,
  onStartedAt,
  onQuickSave,
  onFocusTimer,
}: {
  state: AppState;
  now: number;
  intention: string;
  busy: boolean;
  onIntention: (value: string) => void;
  onOpenMenu: () => void;
  onEditPins: () => void;
  onOpenAdd: () => void;
  onStart: (activity: Activity) => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onDiscard: () => void;
  onStartedAt: (startedAt: Date) => void;
  onQuickSave: (input: { activityId: string; startedAt: string; endedAt: string; intention: string }) => void;
  onFocusTimer: () => void;
}) {
  const today = new Date(now);
  const todayBlocks = state.blocks.filter((block) => sameDay(new Date(block.startedAt), today));
  const todayMs = todayBlocks.reduce((sum, block) => sum + blockDurationMs(block), 0);
  const todayCats = [...new Set(todayBlocks.map((block) => block.category))];
  const pinned = state.pins
    .map((id) => state.activities.find((activity) => activity.id === id))
    .filter((activity): activity is Activity => Boolean(activity && !activity.archived));
  const active = state.activities.filter((activity) => !activity.archived);
  const dots = active.slice(0, 16);

  return (
    <div className="screen home">
      <div className="hdr">
        <div className="who">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="brand-mark" src="/icons/app-icon-64.png?v=3" width={36} height={36} alt="" />
          <div className="brand-lockup">
            <div className="brand">Good Blocks</div>
            <div className="tagline">Time blocking for life.</div>
          </div>
        </div>
        <button className="icon-btn" type="button" aria-label="Settings" onClick={onOpenMenu}>
          <GearIcon />
        </button>
      </div>

      <div className="today">
        <div>
          <div className="l1">{formatBannerDate(today)} · <em>Today</em></div>
          <div className="l2">
            {todayBlocks.length === 0
              ? "Nothing logged yet"
              : `${formatDuration(todayMs)} of good time · ${todayBlocks.length} ${todayBlocks.length === 1 ? "block" : "blocks"}`}
          </div>
        </div>
        <div className="cats">
          {todayCats.map((category) => (
            <i key={category} style={{ ["--pearl-color" as string]: CATEGORY_BY_ID[category].color }} />
          ))}
        </div>
      </div>

      <QuickLog activities={state.activities} busy={busy} onSave={onQuickSave} />

      {state.timer ? (
        <LiveCard
          timer={state.timer}
          now={now}
          intention={intention}
          onIntention={onIntention}
          onPause={onPause}
          onResume={onResume}
          onStop={onStop}
          onDiscard={onDiscard}
          onStartedAt={onStartedAt}
        />
      ) : null}

      <div className="sec">
        <div className="h"><em>Pinned</em>{pinned.length > 0 ? ` · ${pinned.length}` : ""}</div>
        <button className="e" type="button" onClick={onEditPins}>
          Good Blocks
        </button>
      </div>

      {pinned.length === 0 ? (
        <div className="empty-pins">Turn on a few Good Blocks for Home. The Good Blocks button opens the list.</div>
      ) : (
        <div className="grid">
          {pinned.map((activity) => {
            const color = CATEGORY_BY_ID[activity.category];
            const running = state.timer?.activityId === activity.id;
            const paused = Boolean(running && state.timer?.pausedAt);
            const mine = state.blocks.filter((block) => block.activityId === activity.id);
            const last = mine[0] ?? null;
            const activityTodayMs = mine
              .filter((block) => sameDay(new Date(block.startedAt), today))
              .reduce((sum, block) => sum + blockDurationMs(block), 0);
            return (
              <div
                className={`tile${running ? " running" : ""}${paused ? " paused" : ""}`}
                key={activity.id}
                style={{
                  ["--tile" as string]: color.color,
                  ["--tile-tint" as string]: color.tint,
                  ["--tile-ink" as string]: color.ink,
                }}
              >
                <div className="wm" style={{ color: color.color }}>
                  <ActivityIcon name={activity.icon} size={92} />
                </div>
                <div className="top">
                  <div className="ic" style={{ color: color.ink }}>
                    <ActivityIcon name={activity.icon} size={20} />
                  </div>
                  <div className="tile-copy">
                    <div className="nm">
                      <i className="pigment" style={{ background: color.color }} />
                      {activity.shortName}
                    </div>
                    <span className="pill-tag">{defaultMinutesFor(activity.slug)}M</span>
                  </div>
                </div>
                <div className="last">
                  {tileLastLabel({
                    running: Boolean(running),
                    paused,
                    lastStartedAt: last?.startedAt ?? null,
                    todayMs: activityTodayMs,
                    now: today,
                  })}
                </div>
                {running && state.timer ? (
                  <button
                    className="live-pill"
                    type="button"
                    style={{ color: color.ink }}
                    onClick={onFocusTimer}
                    aria-label={`${activity.shortName} is timing`}
                  >
                    {paused ? <PauseIcon size={11} color={color.ink} /> : <i />}
                    {paused ? "Paused" : formatClock(timerElapsedMs(state.timer, now))}
                  </button>
                ) : (
                  <button
                    className="st"
                    type="button"
                    onClick={() => onStart(activity)}
                  >
                    <PlayIcon />
                    Start
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="home-all">
        <button className="all" type="button" onClick={onOpenAdd}>
          <span className="plus">
            <PlusIcon />
          </span>
          <span>
            <span className="t1">All {active.length} activities</span>
            <span className="t2">Start a timer or log a past block</span>
          </span>
          <span className="dots4">
            {dots.map((activity) => (
              <i key={activity.id} style={{ ["--pearl-color" as string]: CATEGORY_BY_ID[activity.category].color }} />
            ))}
          </span>
        </button>
      </div>
    </div>
  );
}

function LiveCard({
  timer,
  now,
  intention,
  onIntention,
  onPause,
  onResume,
  onStop,
  onDiscard,
  onStartedAt,
}: {
  timer: Timer;
  now: number;
  intention: string;
  onIntention: (value: string) => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onDiscard: () => void;
  onStartedAt: (startedAt: Date) => void;
}) {
  const color = CATEGORY_BY_ID[timer.category];
  const elapsed = timerElapsedMs(timer, now);
  const clock = formatClockHms(elapsed);
  const paused = Boolean(timer.pausedAt);
  const targetMs = timer.targetMinutes ? timer.targetMinutes * 60_000 : null;
  const progress = targetMs ? Math.min(100, (elapsed / targetMs) * 100) : 0;
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const node = area.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${node.scrollHeight}px`;
  }, [intention]);

  return (
    <div
      className={`live${paused ? " paused" : ""}`}
      id="live-timer"
      style={{
        ["--wash" as string]: color.tint,
        ["--pigment" as string]: color.color,
        ["--pigment-ink" as string]: color.ink,
      }}
    >
      <div className="wm" style={{ color: color.color }}>
        <ActivityIcon name={timer.icon} size={150} />
      </div>
      <div className="live-start">
        <TimeField
          label="Start Time"
          value={new Date(timer.startedAt)}
          onChange={onStartedAt}
          max={new Date(now)}
        />
      </div>
      <div className="row1">
        <div className="circ" style={{ background: color.tint, color: color.color }}>
          <ActivityIcon name={timer.icon} size={28} />
        </div>
        <div>
          <div className="nm">{timer.shortName}</div>
          <div className="sub">
            <i className="pearl-dot" />
            {paused ? "Paused" : "Timing"}
            {timer.targetMinutes ? ` · ${timer.targetMinutes}m target` : " · Open"}
          </div>
        </div>
      </div>
      <div className="live-clock" aria-live="polite">
        <div>
          <b>{clock.hours}</b>
          <span>HOURS</span>
        </div>
        <i>:</i>
        <div>
          <b>{clock.minutes}</b>
          <span>MIN</span>
        </div>
        <i>:</i>
        <div>
          <b>{clock.seconds}</b>
          <span>SEC</span>
        </div>
      </div>
      <label className="intent-live">
        <ActivityIcon name="content" size={15} />
        <textarea
          ref={area}
          rows={1}
          value={intention}
          placeholder="Add Details"
          aria-label="Add Details"
          onChange={(event) => onIntention(event.target.value.slice(0, 280))}
        />
      </label>
      {targetMs ? (
        <div className="prog" aria-hidden="true">
          <b style={{ width: `${progress}%` }} />
        </div>
      ) : null}
      <div className="live-btns">
        {paused ? (
          <button className="pause" type="button" onClick={onResume}>
            <PlayIcon size={12} />
            Resume
          </button>
        ) : (
          <button className="pause" type="button" onClick={onPause}>
            <PauseIcon color="currentColor" />
            Pause
          </button>
        )}
        <button className="stop" type="button" onClick={onStop}>
          <span className="stop-hw">
            <StopIcon color="#fff8ea" />
          </span>
          Stop & Save
        </button>
      </div>
      <button className="discard" type="button" onClick={onDiscard}>
        Discard
      </button>
    </div>
  );
}
