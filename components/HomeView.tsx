"use client";

import { useEffect, useRef, useState } from "react";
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
import type { Activity, AppState, Block, Timer } from "@/lib/types";
import { BlockShape3D } from "./BlockShape3D";
import { ChevronIcon, GearIcon, PauseIcon, PlayIcon, StopIcon } from "./Icons";
import { CoachCard } from "./CoachCard";
import { TellGoodBlocks } from "./TellGoodBlocks";
import { TimeField } from "./TimeField";
import { TodayStack } from "./TodayStack";

export function HomeView({
  state,
  now,
  intention,
  busy,
  onIntention,
  onOpenMenu,
  onEditPins,
  onOpenAdd,
  onQuickLog,
  onOpenTickTick,
  onStart,
  onStartSuggested,
  onPause,
  onResume,
  onStop,
  onDiscard,
  onStartedAt,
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
  intention: string;
  busy: boolean;
  onIntention: (value: string) => void;
  onOpenMenu: () => void;
  onEditPins: () => void;
  onOpenAdd: () => void;
  onQuickLog: (activity: Activity) => void;
  onOpenTickTick: () => void;
  onStart: (activity: Activity) => void;
  onStartSuggested: (activity: Activity, minutes: number) => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onDiscard: () => void;
  onStartedAt: (startedAt: Date) => void;
  onQuickSave: (input: { activityId: string; startedAt: string; endedAt: string; intention: string; oneOffName?: string }) => void;
  onAddAndLog: (input: { name: string; startedAt: string; endedAt: string; intention: string }) => void;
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
  const today = new Date(now);
  const todayBlocks = state.blocks.filter((block) => sameDay(new Date(block.startedAt), today));
  const todayMs = todayBlocks.reduce((sum, block) => sum + blockDurationMs(block), 0);
  const todayCats = [...new Set(todayBlocks.map((block) => block.category))];
  const pinned = state.pins
    .map((id) => state.activities.find((activity) => activity.id === id))
    .filter((activity): activity is Activity => Boolean(activity && !activity.archived));
  const active = state.activities.filter((activity) => !activity.archived);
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

      <CoachCard
        activities={state.activities}
        refreshKey={`${todayBlocks.map((block) => block.id).join(",")}|${state.timer?.startedAt ?? ""}`}
        busy={busy}
        hidden={Boolean(state.timer)}
        onStart={onStartSuggested}
      />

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

      <TodayStack
        blocks={todayBlocks}
        activities={state.activities}
        intentions={intentions}
        timer={state.timer}
        now={now}
        onOpen={onEditBlock}
        onActivate={onActivateIntention}
        onRemoveIntention={onRemoveIntention}
        onReorderIntentions={onReorderIntentions}
        onDropActivity={onDropIntention}
        onPlan={() => setPlanning((value) => !value)}
      />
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
            const minutes = defaultMinutesFor(activity.slug);
            const recency = tileLastLabel({
              running: Boolean(running),
              paused,
              lastStartedAt: last?.startedAt ?? null,
              todayMs: activityTodayMs,
              now: today,
            })
              .replace(/^Last: /, "")
              .replace(/^Today · /, "Today ")
              .replace(/^Not logged yet$/, "");
            const meta = running && state.timer
              ? `${minutes}m · ${paused ? "Paused" : formatClock(timerElapsedMs(state.timer, now))}`
              : recency
                ? `${minutes}m · ${recency}`
                : `${minutes}m`;
            return (
              <div
                className={`tile${running ? " running" : ""}${paused ? " paused" : ""}`}
                key={activity.id}
                draggable={!running}
                onDragStart={(event) => {
                  event.dataTransfer.setData("text/activity-id", activity.id);
                  event.dataTransfer.effectAllowed = "copy";
                }}
                onPointerDown={(event) => {
                  if (running || event.button !== 0) return;
                  const startX = event.clientX;
                  const startY = event.clientY;
                  const tile = event.currentTarget;
                  const move = (next: PointerEvent) => {
                    if (Math.hypot(next.clientX - startX, next.clientY - startY) < 12) return;
                    tile.setPointerCapture?.(next.pointerId);
                  };
                  const up = (next: PointerEvent) => {
                    window.removeEventListener("pointermove", move);
                    window.removeEventListener("pointerup", up);
                    if (Math.hypot(next.clientX - startX, next.clientY - startY) < 12) return;
                    const target = document.elementFromPoint(next.clientX, next.clientY);
                    if (target?.closest(".today-stack")) onDropIntention(activity.id);
                  };
                  window.addEventListener("pointermove", move);
                  window.addEventListener("pointerup", up);
                }}
                style={{
                  ["--tile" as string]: color.color,
                  ["--tile-tint" as string]: color.tint,
                  ["--tile-ink" as string]: color.ink,
                }}
              >
                <button
                  className="tile-hit"
                  type="button"
                  aria-label={running ? `${activity.name} is timing` : `Start ${activity.name}`}
                  onClick={() => (running ? onFocusTimer() : onStart(activity))}
                >
                  <span className="ic">
                    <BlockShape3D shape={activity.shape} color={activity.color} size={66} building={Boolean(running && !paused)} />
                  </span>
                  <span className="nm">{activity.name}</span>
                  <span className="last">{meta}</span>
                </button>
                {running ? (
                  <span className="tile-live" aria-hidden="true">
                    {paused ? <PauseIcon size={11} color="#1c1917" /> : <i />}
                  </span>
                ) : (
                  <>
                  <button
                    className="tile-plan"
                    type="button"
                    aria-label={`Plan ${activity.name}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      onDropIntention(activity.id);
                    }}
                  >
                    Plan
                  </button>
                  <button
                    className="tile-log"
                    type="button"
                    aria-label={`Log ${activity.name}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      onQuickLog(activity);
                    }}
                  >
                    +
                  </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="home-all">
        <button className="ticktick-home" type="button" onClick={onOpenTickTick}>
          TickTick tasks
        </button>
        <button className="all" type="button" onClick={onOpenAdd}>
          <span>
            <span className="t1">All {active.length} activities</span>
            <span className="t2">Start a timer or log a past block</span>
          </span>
          <span className="all-chevron">
            <ChevronIcon dir="right" size={16} />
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
  const color = { color: timer.color, tint: "#F6F4EF", ink: "#1C1917" };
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
      <div className="row1">
        <div className="circ">
          <BlockShape3D shape={timer.shape} color={timer.color} size={104} building={!paused} />
        </div>
        <div>
          <div className="nm">{timer.ticktickTitle || timer.activityName}</div>
          <div className="sub">
            <i className="pearl-dot" />
            {paused ? "Paused" : "Timing"}
            {timer.ticktickTitle ? ` · ${timer.activityName}` : ""}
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
        <TimeField
          label="Start Time"
          value={new Date(timer.startedAt)}
          onChange={onStartedAt}
          max={new Date(now)}
        />
        <button className="stop" type="button" onClick={onStop}>
          <span className="stop-hw">
            <StopIcon color="#fff8ea" />
          </span>
          Stop & Save
        </button>
      </div>
      <div className="live-quiet">
        {paused ? (
          <button type="button" onClick={onResume}>
            <PlayIcon size={12} />
            Resume
          </button>
        ) : (
          <button type="button" onClick={onPause}>
            <PauseIcon color="currentColor" />
            Pause
          </button>
        )}
        <button className="discard" type="button" onClick={onDiscard}>
          Discard
        </button>
      </div>
    </div>
  );
}
