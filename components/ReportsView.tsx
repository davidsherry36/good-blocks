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
          now={now}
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
  now,
  blocks,
  activities,
  onPrev,
  onNext,
  onEdit,
}: {
  day: Date;
  today: Date;
  now: number;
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
      <DayHourTimeline day={day} today={today} now={now} blocks={ordered} onEdit={onEdit} />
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

const HOUR_PX = 62;
const MIN_BAR = 34;

function mineralTone(hex: string) {
  const raw = hex.replace("#", "");
  const full = raw.length === 3 ? raw.split("").map((char) => char + char).join("") : raw;
  const value = Number.parseInt(full, 16);
  if (!Number.isFinite(value) || full.length !== 6) return { bg: "#c4b8a4", ink: "#2a2c28" };
  const mix = (channel: number) => Math.round(channel * 0.78 + 78 * 0.22);
  const red = mix((value >> 16) & 255);
  const green = mix((value >> 8) & 255);
  const blue = mix(value & 255);
  const lum = 0.299 * red + 0.587 * green + 0.114 * blue;
  return { bg: `rgb(${red}, ${green}, ${blue})`, ink: lum > 168 ? "#2a2c28" : "#f7f4ee" };
}

function hourLabel(hour: number) {
  const normalized = ((hour % 24) + 24) % 24;
  const suffix = normalized >= 12 ? "pm" : "am";
  const display = normalized % 12 === 0 ? 12 : normalized % 12;
  return `${display}${suffix}`;
}

function DayHourTimeline({
  day,
  today,
  now,
  blocks,
  onEdit,
}: {
  day: Date;
  today: Date;
  now: number;
  blocks: Block[];
  onEdit: (block: Block) => void;
}) {
  const dayStart = startOfDay(day).getTime();
  const minutesOf = (iso: string) => (new Date(iso).getTime() - dayStart) / 60_000;
  const starts = blocks.map((block) => minutesOf(block.startedAt));
  const ends = blocks.map((block) => minutesOf(block.endedAt));
  const earliest = starts.length ? Math.min(...starts) : 6 * 60;
  const latest = ends.length ? Math.max(...ends) : 22 * 60;
  const rangeStart = Math.floor(Math.min(6 * 60, earliest) / 60) * 60;
  const rangeEnd = Math.ceil(Math.max(22 * 60, latest) / 60) * 60;
  const hours = Array.from({ length: (rangeEnd - rangeStart) / 60 + 1 }, (_, index) => rangeStart / 60 + index);
  const height = ((rangeEnd - rangeStart) / 60) * HOUR_PX;
  const isToday = sameDay(day, today);
  const nowMinute = (now - dayStart) / 60_000;
  const showNow = isToday && nowMinute >= rangeStart && nowMinute <= rangeEnd;

  const placed = blocks.map((block) => {
    const start = minutesOf(block.startedAt);
    const end = Math.max(start + 8, minutesOf(block.endedAt));
    return { block, start, end };
  });
  const lanes = placed.map(() => 0);
  for (let index = 0; index < placed.length; index += 1) {
    const used = new Set<number>();
    for (let earlier = 0; earlier < index; earlier += 1) {
      const overlaps = placed[earlier]!.end > placed[index]!.start && placed[earlier]!.start < placed[index]!.end;
      if (overlaps) used.add(lanes[earlier]!);
    }
    let lane = 0;
    while (used.has(lane)) lane += 1;
    lanes[index] = lane;
  }
  const laneCount = Math.max(1, ...lanes, 0);

  return (
    <div className="day-hours" aria-label="Hourly day">
      <div className="day-hours-axis" style={{ height }}>
        {hours.map((hour) => (
          <span key={hour} style={{ top: ((hour * 60 - rangeStart) / 60) * HOUR_PX }}>
            {hourLabel(hour)}
          </span>
        ))}
      </div>
      <div className="day-hours-plot" style={{ height }}>
        {hours.map((hour) => (
          <i key={hour} className="day-hours-line" style={{ top: ((hour * 60 - rangeStart) / 60) * HOUR_PX }} />
        ))}
        {showNow ? <i className="day-hours-now" style={{ top: ((nowMinute - rangeStart) / 60) * HOUR_PX }} /> : null}
        {placed.map((item, index) => {
          const top = ((item.start - rangeStart) / 60) * HOUR_PX;
          const rawHeight = ((item.end - item.start) / 60) * HOUR_PX;
          const tone = mineralTone(item.block.color);
          const width = `calc((100% - 8px) / ${laneCount})`;
          const left = `calc(4px + ${lanes[index]} * (100% - 8px) / ${laneCount})`;
          return (
            <button
              key={item.block.id}
              type="button"
              className="day-hours-bar"
              style={{ top, height: Math.max(MIN_BAR, rawHeight), left, width, background: tone.bg, color: tone.ink }}
              onClick={() => onEdit(item.block)}
            >
              <span>
                <i style={{ background: tone.ink }} />
                {item.block.ticktickTitle || item.block.activityName}
              </span>
              <b>{formatDuration(blockDurationMs(item.block))}</b>
            </button>
          );
        })}
      </div>
    </div>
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
