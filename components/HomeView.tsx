"use client";

import { useRef, useState } from "react";
import { defaultMinutesFor } from "@/lib/catalog";
import {
  addDays,
  formatClock,
  formatSinceLast,
  sameDay,
  startOfDay,
  timerElapsedMs,
} from "@/lib/time";
import type { Activity, AppState, Block } from "@/lib/types";
import { BlockShape3D } from "./BlockShape3D";
import { ChevronIcon, MenuIcon } from "./Icons";
import { TellGoodBlocks } from "./TellGoodBlocks";
import { TodayStack } from "./TodayStack";

const LOG_MINUTES = [15, 30, 45] as const;

export function HomeView({
  state,
  now,
  busy,
  onOpenMore,
  onOpenLibrary,
  onStart,
  onStartSuggested,
  onLogPast,
  onQuickSave,
  onAddAndLog,
  onRememberPhrase,
  onFocusTimer,
  onEditBlock,
  intentions,
  onActivateIntention,
  onRemoveIntention,
  onReorderIntentions,
  onDropIntention,
}: {
  state: AppState;
  now: number;
  busy: boolean;
  onOpenMore: () => void;
  onOpenLibrary: () => void;
  onStart: (activity: Activity) => void;
  onStartSuggested: (activity: Activity, minutes: number) => void;
  onLogPast: (activity: Activity, minutes: number) => void;
  onQuickSave: (input: { activityId: string; startedAt: string; endedAt: string; intention: string; oneOffName?: string }) => void;
  onAddAndLog: (input: { name: string; startedAt: string; endedAt: string; intention: string; category?: "body" | "people" | "craft" | "wealth"; stoneId?: string }) => void;
  onRememberPhrase: (phrase: string, activityId: string) => Promise<void> | void;
  onFocusTimer: () => void;
  onEditBlock: (block: Block) => void;
  intentions: string[];
  onActivateIntention: (activity: Activity) => void;
  onRemoveIntention: (activityId: string) => void;
  onReorderIntentions: (activityIds: string[]) => void;
  onDropIntention: (activityId: string) => void;
}) {
  const [planning, setPlanning] = useState(false);
  const [logFor, setLogFor] = useState<Activity | null>(null);
  const [day, setDay] = useState(() => startOfDay(new Date(now)));
  const hold = useRef<number | null>(null);
  const held = useRef(false);
  const today = startOfDay(new Date(now));
  const viewingToday = sameDay(day, today);
  const dayBlocks = state.blocks.filter((block) => sameDay(new Date(block.startedAt), day));
  const pinned = state.pins
    .map((id) => state.activities.find((activity) => activity.id === id))
    .filter((activity): activity is Activity => Boolean(activity && !activity.archived));
  const dayLabel = new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(day);

  function clearHold() {
    if (hold.current != null) window.clearTimeout(hold.current);
    hold.current = null;
  }

  return (
    <div className="screen home gallery-home">
      <div className="gallery-hdr">
        <div className="gallery-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="brand-mark" src="/icons/app-icon-64.png?v=3" width={28} height={28} alt="" />
          <span>Good Blocks</span>
        </div>
        <button className="icon-btn quiet" type="button" aria-label="Library and settings" onClick={onOpenMore}>
          <MenuIcon size={20} />
        </button>
      </div>

      <div className="day-stage">
        <button className="day-step" type="button" aria-label="Previous day" onClick={() => setDay(addDays(day, -1))}>
          <ChevronIcon dir="left" size={18} />
        </button>
        <h1 className="day-title">{dayLabel}</h1>
        <button
          className="day-step"
          type="button"
          aria-label="Next day"
          disabled={day.getTime() >= today.getTime()}
          onClick={() => setDay(addDays(day, 1))}
        >
          <ChevronIcon dir="right" size={18} />
        </button>
      </div>

      <div className="gallery-cairn" key={day.toISOString()}>
        <TodayStack
          blocks={dayBlocks}
          activities={state.activities}
          intentions={viewingToday ? intentions : []}
          timer={viewingToday ? state.timer : null}
          now={now}
          onOpen={onEditBlock}
          onActivate={onActivateIntention}
          onRemoveIntention={onRemoveIntention}
          onReorderIntentions={onReorderIntentions}
          onDropActivity={onDropIntention}
          onPlan={() => setPlanning((value) => !value)}
        />
      </div>

      <TellGoodBlocks
        activities={state.activities}
        aliases={state.aliases ?? []}
        pins={state.pins}
        blocks={state.blocks}
        busy={busy}
        onStart={onStartSuggested}
        onLog={onQuickSave}
        onAddAndLog={onAddAndLog}
        onRemember={onRememberPhrase}
      />

      <div className="start-block-head">
        <span>Start a block</span>
        <button type="button" onClick={onOpenLibrary}>
          All stones
        </button>
      </div>

      {pinned.length === 0 ? (
        <button className="empty-pins" type="button" onClick={onOpenMore}>
          Choose a few stones for Today.
        </button>
      ) : (
        <div className="start-stone-row">
          {pinned.map((activity) => {
            const running = state.timer?.activityId === activity.id;
            const paused = Boolean(running && state.timer?.pausedAt);
            const last = state.blocks.find((block) => block.activityId === activity.id) ?? null;
            const hint = running && state.timer
              ? `${paused ? "Paused" : "Live"} · ${formatClock(timerElapsedMs(state.timer, now))}`
              : formatSinceLast(last ? new Date(last.endedAt || last.startedAt) : null, new Date(now));
            return (
              <button
                key={activity.id}
                className={`start-stone${running ? " running" : ""}`}
                type="button"
                aria-label={running ? `${activity.name} is timing` : `Start ${activity.name}`}
                draggable={!running}
                onDragStart={(event) => {
                  event.dataTransfer.setData("text/activity-id", activity.id);
                  event.dataTransfer.effectAllowed = "copy";
                }}
                onPointerDown={() => {
                  if (running) return;
                  held.current = false;
                  clearHold();
                  hold.current = window.setTimeout(() => {
                    held.current = true;
                    setLogFor(activity);
                  }, 420);
                }}
                onPointerUp={clearHold}
                onPointerLeave={clearHold}
                onPointerCancel={clearHold}
                onClick={() => {
                  if (held.current) {
                    held.current = false;
                    return;
                  }
                  if (running) onFocusTimer();
                  else onStart(activity);
                }}
                onContextMenu={(event) => {
                  event.preventDefault();
                  if (!running) setLogFor(activity);
                }}
              >
                <BlockShape3D shape={activity.shape} color={activity.color} size={78} building={Boolean(running && !paused)} />
                <b>{activity.shortName || activity.name}</b>
                {hint ? <small>{hint}</small> : null}
              </button>
            );
          })}
        </div>
      )}

      {planning ? (
        <div className="plan-picker">
          {state.activities
            .filter((activity) => !activity.archived && activity.slug !== "one-off" && activity.slug !== "ticktick-task")
            .map((activity) => (
              <button
                key={activity.id}
                type="button"
                onClick={() => {
                  onDropIntention(activity.id);
                  setPlanning(false);
                }}
              >
                {activity.shortName}
              </button>
            ))}
        </div>
      ) : null}

      {logFor ? (
        <div className="wheel-back" role="dialog" aria-label={`Log ${logFor.name}`}>
          <div className="wheel-sheet log-past-sheet">
            <div className="wheel-head">
              <button type="button" className="wheel-cancel" onClick={() => setLogFor(null)}>
                Cancel
              </button>
              <div className="wheel-title">Just finished?</div>
              <span className="wheel-done" />
            </div>
            <p className="live-adjust-lead">{logFor.name}</p>
            <div className="log-past-grid">
              {[...new Set([defaultMinutesFor(logFor.slug), ...LOG_MINUTES])].map((minutes) => (
                <button
                  key={minutes}
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    onLogPast(logFor, minutes);
                    setLogFor(null);
                  }}
                >
                  {minutes}m
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
