"use client";

import { useState } from "react";
import { formatSteps, isWalkActivity } from "@/lib/catalog";
import {
  addDays,
  blockDurationMs,
  dayKey,
  formatDuration,
  formatRange,
  formatShortDate,
  formatWeekRange,
  sameDay,
  startOfDay,
  startOfWeek,
} from "@/lib/time";
import type { Activity, Block } from "@/lib/types";
import { BlockShape3D } from "./BlockShape3D";
import { DaySculpture } from "./DaySculpture";
import { StoneCairn } from "./StoneCairn";
import { ChevronIcon } from "./Icons";

type ReportTab = "daily" | "weekly";

function inRange(block: Block, start: Date, end: Date) {
  const t = new Date(block.startedAt).getTime();
  return t >= start.getTime() && t < end.getTime();
}

function totalMs(blocks: Block[]) {
  return blocks.reduce((sum, block) => sum + blockDurationMs(block), 0);
}

function streakDays(blocks: Block[], today: Date) {
  const days = new Set(blocks.map((block) => dayKey(new Date(block.startedAt))));
  let cursor = startOfDay(today);
  if (!days.has(dayKey(cursor))) cursor = addDays(cursor, -1);
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function ReportsView({
  blocks,
  activities,
  now,
  weekStartKey,
  weekReflection,
  onEdit,
  onSaveReflection,
}: {
  blocks: Block[];
  activities: Activity[];
  now: number;
  weekStartKey: string;
  weekReflection: string;
  onExport?: () => void;
  onEdit: (block: Block) => void;
  onSaveReflection: (note: string) => void;
}) {
  const [tab, setTab] = useState<ReportTab>("daily");
  const [anchor, setAnchor] = useState(() => startOfDay(new Date()));
  const today = startOfDay(new Date(now));
  const weekStart = startOfWeek(anchor);
  const weekEnd = addDays(weekStart, 7);
  const weekBlocks = blocks.filter((block) => inRange(block, weekStart, weekEnd));
  const dayBlocks = blocks.filter((block) => sameDay(new Date(block.startedAt), anchor));

  return (
    <div className="screen reports-screen">
      <div className="page-hdr reports-hdr">
        <div className="page-title">Reports</div>
      </div>
      <div className="seg compact reports-seg" style={{ ["--seg-count" as string]: 2, ["--seg-index" as string]: tab === "daily" ? 0 : 1 }}>
        <i className="seg-thumb" />
        <button type="button" className={tab === "daily" ? "on" : ""} onClick={() => setTab("daily")}>
          Daily
        </button>
        <button type="button" className={tab === "weekly" ? "on" : ""} onClick={() => setTab("weekly")}>
          Weekly
        </button>
      </div>

      {tab === "daily" ? (
        <DailyReport
          day={anchor}
          today={today}
          blocks={dayBlocks}
          activities={activities}
          onPrev={() => setAnchor(addDays(anchor, -1))}
          onNext={() => setAnchor(addDays(anchor, 1))}
          onEdit={onEdit}
        />
      ) : (
        <WeeklyReport
          weekStart={weekStart}
          today={today}
          blocks={weekBlocks}
          allBlocks={blocks}
          weekStartKey={weekStartKey}
          weekReflection={weekReflection}
          onPrev={() => setAnchor(addDays(weekStart, -7))}
          onNext={() => setAnchor(addDays(weekStart, 7))}
          onSelectDay={(day) => {
            setAnchor(day);
            setTab("daily");
          }}
          onEdit={onEdit}
          onSaveReflection={onSaveReflection}
        />
      )}
    </div>
  );
}

function Stepper({
  title,
  onPrev,
  onNext,
  nextDisabled,
}: {
  title: string;
  onPrev: () => void;
  onNext: () => void;
  nextDisabled?: boolean;
}) {
  return (
    <div className="wk reports-stepper">
      <button className="arr" type="button" aria-label="Previous" onClick={onPrev}>
        <ChevronIcon dir="left" />
      </button>
      <div className="t">{title}</div>
      <button className="arr" type="button" aria-label="Next" onClick={onNext} disabled={nextDisabled}>
        <ChevronIcon dir="right" />
      </button>
    </div>
  );
}

function DailyReport({
  day,
  today,
  blocks,
  activities,
  onPrev,
  onNext,
  onEdit,
}: {
  day: Date;
  today: Date;
  blocks: Block[];
  activities: Activity[];
  onPrev: () => void;
  onNext: () => void;
  onEdit: (block: Block) => void;
}) {
  const ordered = blocks.slice().sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime());
  return (
    <>
      <Stepper
        title={new Intl.DateTimeFormat("en-US", { weekday: "long", month: "short", day: "numeric" }).format(day)}
        onPrev={onPrev}
        onNext={onNext}
        nextDisabled={day.getTime() >= today.getTime()}
      />
      <div className="report-hero">
        <b>{formatDuration(totalMs(blocks))}</b>
        <span>
          {blocks.length} {blocks.length === 1 ? "stone" : "stones"}
        </span>
      </div>
      <div className="report-cairn">
        <DaySculpture blocks={blocks} activities={activities} onOpen={onEdit} />
      </div>
      {ordered.length === 0 ? (
        <div className="empty">No stones on this day.</div>
      ) : (
        <div className="log-card report-timeline">
          {ordered.map((block) => (
            <button className="log-row" type="button" key={block.id} onClick={() => onEdit(block)}>
              <span className="log-ic">
                <BlockShape3D shape={block.shape} color={block.color} size={32} />
              </span>
              <span className="log-main">
                <span className="name">{block.ticktickTitle || block.activityName}</span>
                <span className="meta">{formatRange(block.startedAt, block.endedAt)}</span>
                {isWalkActivity(block) && formatSteps(block.steps) ? <span className="steps">{formatSteps(block.steps)}</span> : null}
              </span>
              <span className="log-dur">{formatDuration(blockDurationMs(block))}</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

function WeeklyReport({
  weekStart,
  today,
  blocks,
  allBlocks,
  weekStartKey,
  weekReflection,
  onPrev,
  onNext,
  onSelectDay,
  onEdit,
  onSaveReflection,
}: {
  weekStart: Date;
  today: Date;
  blocks: Block[];
  allBlocks: Block[];
  weekStartKey: string;
  weekReflection: string;
  onPrev: () => void;
  onNext: () => void;
  onSelectDay: (day: Date) => void;
  onEdit: (block: Block) => void;
  onSaveReflection: (note: string) => void;
}) {
  const thisWeek = startOfWeek(today);
  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const activeDays = days.filter((day) => blocks.some((block) => sameDay(new Date(block.startedAt), day))).length;
  const ranked = [...blocks.reduce((map, block) => {
    const current = map.get(block.activityId) ?? {
      id: block.activityId,
      name: block.activityName,
      shape: block.shape,
      color: block.color,
      ms: 0,
      count: 0,
    };
    current.ms += blockDurationMs(block);
    current.count += 1;
    map.set(block.activityId, current);
    return map;
  }, new Map<string, { id: string; name: string; shape: string; color: string; ms: number; count: number }>()).values()]
    .sort((a, b) => b.ms - a.ms);
  const streak = streakDays(allBlocks, today);

  return (
    <>
      <Stepper
        title={formatWeekRange(weekStart)}
        onPrev={onPrev}
        onNext={onNext}
        nextDisabled={weekStart.getTime() >= thisWeek.getTime()}
      />
      <div className="report-hero">
        <b>{formatDuration(totalMs(blocks))}</b>
        <span>
          {activeDays} {activeDays === 1 ? "day" : "days"} · {streak} day streak
        </span>
      </div>
      <div className="week-cairns" role="list">
        {days.map((day) => {
          const mine = blocks
            .filter((block) => sameDay(new Date(block.startedAt), day))
            .sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime());
          return (
            <button
              key={dayKey(day)}
              type="button"
              className={`week-cairn${sameDay(day, today) ? " is-today" : ""}`}
              onClick={() => onSelectDay(day)}
            >
              <span className="week-cairn-stack">
                {mine.length > 0 ? (
                  <StoneCairn
                    width={46}
                    height={148}
                    pieces={mine.slice(-7).map((block) => ({
                      id: block.id,
                      stone: block.shape,
                      label: block.activityName,
                    }))}
                  />
                ) : (
                  <i className="week-cairn-empty" />
                )}
              </span>
              <small>{new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(day)}</small>
            </button>
          );
        })}
      </div>
      {ranked.length === 0 ? (
        <div className="empty">No stones this week.</div>
      ) : (
        <div className="report-rank">
          {ranked.map((row) => (
            <div className="report-rank-row" key={row.id}>
              <BlockShape3D shape={row.shape} color={row.color} size={28} />
              <span>
                <b>{row.name}</b>
                <small>
                  {row.count} {row.count === 1 ? "session" : "sessions"}
                </small>
              </span>
              <strong>{formatDuration(row.ms)}</strong>
            </div>
          ))}
        </div>
      )}
      <ReflectionQuiet key={weekStartKey} initial={weekReflection} onSave={onSaveReflection} />
      {blocks.length > 0 ? (
        <div className="log-card report-timeline">
          {blocks
            .slice()
            .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())
            .slice(0, 8)
            .map((block) => (
              <button className="log-row" type="button" key={block.id} onClick={() => onEdit(block)}>
                <span className="log-ic">
                  <BlockShape3D shape={block.shape} color={block.color} size={28} />
                </span>
                <span className="log-main">
                  <span className="name">{block.activityName}</span>
                  <span className="meta">
                    {formatShortDate(new Date(block.startedAt))} · {formatRange(block.startedAt, block.endedAt)}
                  </span>
                </span>
                <span className="log-dur">{formatDuration(blockDurationMs(block))}</span>
              </button>
            ))}
        </div>
      ) : null}
    </>
  );
}

function ReflectionQuiet({ initial, onSave }: { initial: string; onSave: (note: string) => void }) {
  const [note, setNote] = useState(initial);
  return (
    <label className="report-reflect">
      <span>This week</span>
      <input
        value={note}
        maxLength={280}
        placeholder="A quiet note, if you want one"
        onChange={(event) => setNote(event.target.value)}
        onBlur={() => {
          if (note !== initial) onSave(note);
        }}
      />
    </label>
  );
}
