"use client";

import { useEffect, useRef } from "react";
import { CATEGORY_BY_ID } from "@/lib/catalog";
import {
  formatBannerDate,
  formatClock,
  formatDuration,
  formatTime,
  sameDay,
  tileLastLabel,
  timerElapsedMs,
  blockDurationMs,
} from "@/lib/time";
import type { Activity, AppState, Timer } from "@/lib/types";
import { ActivityIcon, GearIcon, PauseIcon, PlayIcon, PlusIcon, StopIcon } from "./Icons";

export function HomeView({
  state,
  now,
  intention,
  onIntention,
  onOpenMenu,
  onEditPins,
  onOpenAdd,
  onStart,
  onPause,
  onResume,
  onStop,
  onDiscard,
  onFocusTimer,
}: {
  state: AppState;
  now: number;
  intention: string;
  onIntention: (value: string) => void;
  onOpenMenu: () => void;
  onEditPins: () => void;
  onOpenAdd: () => void;
  onStart: (activity: Activity) => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onDiscard: () => void;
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
          <div className="avatar">{state.viewer.initial}</div>
          <div className="brand">Good Blocks</div>
        </div>
        <button className="icon-btn" type="button" aria-label="Settings" onClick={onOpenMenu}>
          <GearIcon />
        </button>
      </div>

      <div className="today">
        <div>
          <div className="l1">{formatBannerDate(today)} · Today</div>
          <div className="l2">
            {todayBlocks.length === 0
              ? "Ready for a good block"
              : `${formatDuration(todayMs)} of good time · ${todayBlocks.length} ${todayBlocks.length === 1 ? "block" : "blocks"}`}
          </div>
        </div>
        <div className="cats">
          {todayCats.map((category) => (
            <i key={category} style={{ background: CATEGORY_BY_ID[category].color }} />
          ))}
        </div>
      </div>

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
        />
      ) : null}

      <div className="sec">
        <div className="h">{pinned.length > 0 ? `Your ${pinned.length} pinned` : "Your pinned"}</div>
        <button className="e" type="button" onClick={onEditPins}>
          Edit
        </button>
      </div>

      {pinned.length === 0 ? (
        <div className="empty-pins">Pin a few activities you reach for. Edit opens the list.</div>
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
              <div className="tile" key={activity.id} style={{ background: color.color }}>
                <div className="wm">
                  <ActivityIcon name={activity.icon} size={92} />
                </div>
                <div className="top">
                  <div className="ic">
                    <ActivityIcon name={activity.icon} size={20} />
                  </div>
                  <div className="nm">{activity.shortName}</div>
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
                    style={{ color: color.color }}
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
              <i key={activity.id} style={{ background: CATEGORY_BY_ID[activity.category].color }} />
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
}: {
  timer: Timer;
  now: number;
  intention: string;
  onIntention: (value: string) => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onDiscard: () => void;
}) {
  const color = CATEGORY_BY_ID[timer.category];
  const elapsed = timerElapsedMs(timer, now);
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
    <div className="live" id="live-timer" style={{ background: color.color }}>
      <div className="wm">
        <ActivityIcon name={timer.icon} size={150} />
      </div>
      <div className="row1">
        <div className="circ">
          <ActivityIcon name={timer.icon} size={28} />
        </div>
        <div>
          <div className="nm">{timer.shortName}</div>
          <div className="sub">
            {paused ? "Paused" : "Started"} {formatTime(new Date(timer.startedAt))}
            {timer.targetMinutes ? ` · ${timer.targetMinutes}m target` : " · Open"}
          </div>
        </div>
        <div className="time" style={{ color: color.ink }}>
          <i className={paused ? "paused" : "live-dot"} />
          {formatClock(elapsed)}
        </div>
      </div>
      <label className="intent-live">
        <ActivityIcon name="content" size={15} />
        <textarea
          ref={area}
          rows={1}
          value={intention}
          placeholder="Add an intention"
          aria-label="Intention"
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
            <PauseIcon color="#fff" />
            Pause
          </button>
        )}
        <button className="stop" type="button" style={{ color: color.ink }} onClick={onStop}>
          <StopIcon color={color.ink} />
          Stop & Save
        </button>
      </div>
      <button className="discard" type="button" onClick={onDiscard}>
        Discard
      </button>
    </div>
  );
}

export function todaySummary(blocks: AppState["blocks"], now: Date) {
  const todayBlocks = blocks.filter((block) => sameDay(new Date(block.startedAt), now));
  return {
    count: todayBlocks.length,
    ms: todayBlocks.reduce((sum, block) => sum + blockDurationMs(block), 0),
    label: formatDuration(todayBlocks.reduce((sum, block) => sum + blockDurationMs(block), 0)),
  };
}
