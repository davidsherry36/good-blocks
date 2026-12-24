"use client";

import { useState } from "react";
import { CATEGORIES, CATEGORY_BY_ID, formatSteps, isWalkActivity } from "@/lib/catalog";
import {
  addDays,
  blockDurationMs,
  dayKey,
  formatDuration,
  formatRange,
  formatShortDate,
  formatWeekRange,
  lastDoneLabel,
  minutesOfDay,
  sameDay,
  startOfDay,
  startOfWeek,
} from "@/lib/time";
import type { Activity, Block, CategoryId } from "@/lib/types";
import { BlockShape3D } from "./BlockShape3D";
import { DaySculpture } from "./DaySculpture";
import { ChevronIcon, ExportIcon } from "./Icons";

type ReportTab = "day" | "week" | "list" | "summary";

const DAY_START = 0;
const DAY_END = 24 * 60;
const DAY_SPAN = DAY_END - DAY_START;
const HOURS = Array.from({ length: 12 }, (_, index) => {
  const min = index * 120;
  const hour = index * 2;
  const label = hour === 0 ? "12a" : hour < 12 ? `${hour}a` : hour === 12 ? "12p" : `${hour - 12}p`;
  return { label, min };
});

function inRange(block: Block, start: Date, end: Date) {
  const t = new Date(block.startedAt).getTime();
  return t >= start.getTime() && t < end.getTime();
}

function totals(blocks: Block[]) {
  const ms = blocks.reduce((sum, block) => sum + blockDurationMs(block), 0);
  const cats = new Set(blocks.map((block) => block.category)).size;
  return { ms, count: blocks.length, cats };
}

export function ReportsView({
  blocks,
  activities,
  now,
  weekStartKey,
  weekReflection,
  onExport,
  onEdit,
  onSaveReflection,
}: {
  blocks: Block[];
  activities: Activity[];
  now: number;
  weekStartKey: string;
  weekReflection: string;
  onExport: () => void;
  onEdit: (block: Block) => void;
  onSaveReflection: (note: string) => void;
}) {
  const [tab, setTab] = useState<ReportTab>("week");
  const [anchor, setAnchor] = useState(() => startOfDay(new Date()));
  const [rangeDays, setRangeDays] = useState(7);
  const [filter, setFilter] = useState<CategoryId | "all">("all");

  const weekStart = startOfWeek(anchor);
  const weekEnd = addDays(weekStart, 7);
  const weekBlocks = blocks.filter((block) => inRange(block, weekStart, weekEnd));

  return (
    <div className="screen">
      <div className="page-hdr">
        <div className="page-title">Reports</div>
        <button className="icon-btn" type="button" aria-label="Export blocks" onClick={onExport}>
          <ExportIcon />
        </button>
      </div>
      <div
        className="seg compact"
        style={{
          ["--seg-count" as string]: 4,
          ["--seg-index" as string]: ["day", "week", "list", "summary"].indexOf(tab),
        }}
      >
        <i className="seg-thumb" />
        {(
          [
            ["day", "Day"],
            ["week", "Week"],
            ["list", "List"],
            ["summary", "Summary"],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" className={tab === id ? "on" : ""} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>

      {tab === "week" ? (
        <WeekView
          weekStart={weekStart}
          blocks={weekBlocks}
          now={now}
          onPrev={() => setAnchor(addDays(weekStart, -7))}
          onNext={() => setAnchor(addDays(weekStart, 7))}
          onEdit={onEdit}
        />
      ) : null}
      {tab === "day" ? (
        <DayView
          day={anchor}
          blocks={blocks.filter((block) => sameDay(new Date(block.startedAt), anchor))}
          activities={activities}
          onPrev={() => setAnchor(addDays(anchor, -1))}
          onNext={() => setAnchor(addDays(anchor, 1))}
          onEdit={onEdit}
        />
      ) : null}
      {tab === "list" ? (
        <ListView
          weekStart={weekStart}
          blocks={weekBlocks}
          filter={filter}
          onFilter={setFilter}
          onPrev={() => setAnchor(addDays(weekStart, -7))}
          onNext={() => setAnchor(addDays(weekStart, 7))}
          onEdit={onEdit}
        />
      ) : null}
      {tab === "summary" ? (
        <SummaryView
          blocks={blocks}
          activities={activities}
          rangeDays={rangeDays}
          onRange={setRangeDays}
          weekStartKey={weekStartKey}
          weekReflection={weekReflection}
          onSaveReflection={onSaveReflection}
        />
      ) : null}
    </div>
  );
}

function Switcher({
  title,
  subtitle,
  onPrev,
  onNext,
  nextDisabled,
}: {
  title: string;
  subtitle: string;
  onPrev: () => void;
  onNext: () => void;
  nextDisabled?: boolean;
}) {
  return (
    <div className="wk">
      <button className="arr" type="button" aria-label="Previous" onClick={onPrev}>
        <ChevronIcon dir="left" />
      </button>
      <div>
        <div className="t">{title}</div>
        <div className="s">{subtitle}</div>
      </div>
      <button className="arr" type="button" aria-label="Next" onClick={onNext} disabled={nextDisabled}>
        <ChevronIcon dir="right" />
      </button>
    </div>
  );
}

function SummaryStrip({ blocks }: { blocks: Block[] }) {
  const t = totals(blocks);
  return (
    <div className="sum">
      <div>
        <div className="v">{formatDuration(t.ms)}</div>
        <div className="k">good time</div>
      </div>
      <div>
        <div className="v">{t.count}</div>
        <div className="k">blocks logged</div>
      </div>
      <div>
        <div className="v">{t.cats}</div>
        <div className="k">categories</div>
      </div>
    </div>
  );
}

function WeekView({
  weekStart,
  blocks,
  now,
  onPrev,
  onNext,
  onEdit,
}: {
  weekStart: Date;
  blocks: Block[];
  now: number;
  onPrev: () => void;
  onNext: () => void;
  onEdit: (block: Block) => void;
}) {
  const today = new Date(now);
  const thisWeek = startOfWeek(today);
  const subtitle = sameDay(weekStart, thisWeek) ? "This week" : sameDay(weekStart, addDays(thisWeek, -7)) ? "Last week" : "Week";
  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const showNow = days.some((day) => sameDay(day, today));
  const nowTop = (minutesOfDay(today) / DAY_SPAN) * 100;
  const totalMs = blocks.reduce((sum, block) => sum + blockDurationMs(block), 0);
  const averageMs = blocks.length ? totalMs / blocks.length : 0;
  const legendActivities = [...new Map(blocks.map((block) => [block.activityId, block])).values()];

  return (
    <>
      <Switcher
        title={formatWeekRange(weekStart)}
        subtitle={subtitle}
        onPrev={onPrev}
        onNext={onNext}
        nextDisabled={weekStart.getTime() >= thisWeek.getTime()}
      />
      <div className="sum">
        <div>
          <div className="v">{formatDuration(totalMs)}</div>
          <div className="k">good time</div>
        </div>
        <div>
          <div className="v">{blocks.length}</div>
          <div className="k">blocks logged</div>
        </div>
        <div>
          <div className="v">{formatDuration(averageMs)}</div>
          <div className="k">average block</div>
        </div>
      </div>
      <div className="card chart week-chart">
        <div className="ttl">
          <div className="a">This week, by time of day</div>
          <div className="b">Tap a block to edit</div>
        </div>
        <div className="plot">
          <div className="week-days">
            {days.map((day) => (
              <span key={dayKey(day)} className={sameDay(day, today) ? "is-today" : ""}>
                <b>{new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(day)}</b>
                <small>{day.getDate()}</small>
              </span>
            ))}
          </div>
          <div className="week-cols tall">
            {HOURS.map((hour) => {
              const top = `${((hour.min - DAY_START) / DAY_SPAN) * 100}%`;
              return (
                <div key={hour.label}>
                  <div className="gl" style={{ top }} />
                  <div className="hr" style={{ top }}>
                    {hour.label}
                  </div>
                </div>
              );
            })}
            {days.map((day, index) => (
              <div className="dl" key={dayKey(day)} style={{ left: `${(index / 7) * 100}%`, width: `${100 / 7}%` }}>
                <div className="col" style={{ margin: "0 2px" }}>
                  {segmentsForDay(blocks, day).map((segment) => {
                    const block = blocks.find((item) => item.id === segment.id);
                    return (
                      <button
                        key={`${segment.id}-${segment.top}`}
                        type="button"
                        className="blk iconned"
                        style={{
                          top: `${segment.top}%`,
                          height: `${segment.height}%`,
                          minHeight: 16,
                          background: "transparent",
                        }}
                        title={block?.activityName ?? segment.name}
                        aria-label={block?.activityName ?? segment.name}
                        onClick={() => block && onEdit(block)}
                      >
                        <BlockShape3D shape={segment.shape} color={segment.color} size={18} />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            {showNow ? (
              <div className="now-line" style={{ top: `${nowTop}%` }}>
                <i />
              </div>
            ) : null}
          </div>
        </div>
        <div className="legend">
          {CATEGORIES.map((category) => (
            <span key={category.id}>
              <i style={{ ["--pearl-color" as string]: category.color }} />
              {category.name}
            </span>
          ))}
        </div>
        {legendActivities.length > 0 ? (
          <div className="legend symbols">
            {legendActivities.map((block) => (
              <span key={block.activityId}>
                <b>
                  <BlockShape3D shape={block.shape} color={block.color} size={16} />
                </b>
                {block.activityName}
              </span>
            ))}
          </div>
        ) : null}
      </div>
      <CategoryBreakdown blocks={blocks} />
      <ActivityBreakdown blocks={blocks} />
    </>
  );
}

function segmentsForDay(blocks: Block[], day: Date) {
  const dayStart = startOfDay(day).getTime();
  const dayEnd = addDays(startOfDay(day), 1).getTime();
  const segments: { id: string; name: string; icon: string; shape: string; color: string; category: CategoryId; top: number; height: number }[] = [];
  for (const block of blocks) {
    const start = Math.max(new Date(block.startedAt).getTime(), dayStart);
    const end = Math.min(new Date(block.endedAt).getTime(), dayEnd);
    if (end <= start) continue;
    const startMin = minutesOfDay(new Date(start));
    const endMin = end >= dayEnd ? 24 * 60 : minutesOfDay(new Date(end));
    const top = (startMin / DAY_SPAN) * 100;
    const height = Math.max(2.4, ((Math.max(endMin, startMin + 8) - startMin) / DAY_SPAN) * 100);
    segments.push({
      id: block.id,
      name: block.shortName,
      icon: block.icon,
      shape: block.shape,
      color: block.color,
      category: block.category,
      top,
      height: Math.min(height, 100 - top),
    });
  }
  return segments;
}

function ActivityBreakdown({ blocks }: { blocks: Block[] }) {
  const rows = [...blocks.reduce((map, block) => {
    const current = map.get(block.activityId) ?? {
      id: block.activityId,
      name: block.activityName,
      icon: block.icon,
      shape: block.shape,
      color: block.color,
      category: block.category,
      ms: 0,
      count: 0,
      steps: 0,
    };
    current.ms += blockDurationMs(block);
    current.count += 1;
    current.steps += block.steps ?? 0;
    map.set(block.activityId, current);
    return map;
  }, new Map<string, { id: string; name: string; icon: string; shape: string; color: string; category: CategoryId; ms: number; count: number; steps: number }>()).values()]
    .sort((a, b) => b.ms - a.ms);
  if (rows.length === 0) return null;
  const max = Math.max(1, ...rows.map((row) => row.ms));
  return (
    <div className="card bd">
      <div className="a">By activity</div>
      {rows.map((row) => {
        const color = CATEGORY_BY_ID[row.category];
        return (
          <div className="cr" key={row.id}>
            <div className="ci">
              <BlockShape3D shape={row.shape} color={row.color} size={28} />
            </div>
            <div className="mid">
              <div className="top">
                <span>{row.name}</span>
                <span className="m">
                  {formatDuration(row.ms)} · {row.count} {row.count === 1 ? "block" : "blocks"}
                  {row.steps > 0 ? ` · ${formatSteps(row.steps)}` : ""}
                </span>
              </div>
              <div className="bar">
                <b style={{ width: `${(row.ms / max) * 100}%`, background: color.color }} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CategoryBreakdown({ blocks }: { blocks: Block[] }) {
  const rows = CATEGORIES.map((category) => {
    const mine = blocks.filter((block) => block.category === category.id);
    return {
      category,
      ms: mine.reduce((sum, block) => sum + blockDurationMs(block), 0),
      count: mine.length,
    };
  }).filter((row) => row.count > 0);
  const max = Math.max(1, ...rows.map((row) => row.ms));
  const most = [...blocks.reduce((map, block) => {
    const current = map.get(block.activityId) ?? { name: block.activityName, ms: 0 };
    current.ms += blockDurationMs(block);
    map.set(block.activityId, current);
    return map;
  }, new Map<string, { name: string; ms: number }>()).values()]
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 3);

  if (rows.length === 0) {
    return <div className="empty">No blocks in this week.</div>;
  }

  return (
    <div className="card bd">
      <div className="a">By category</div>
      {rows
        .slice()
        .sort((a, b) => b.ms - a.ms)
        .map((row) => (
          <div className="cr" key={row.category.id}>
            <div className="ci">
              <i className="pigment" style={{ background: row.category.color, width: 10, height: 10 }} />
            </div>
            <div className="mid">
              <div className="top">
                <span>{row.category.name}</span>
                <span className="m">
                  {formatDuration(row.ms)} · {row.count} {row.count === 1 ? "block" : "blocks"}
                </span>
              </div>
              <div className="bar">
                <b style={{ width: `${(row.ms / max) * 100}%`, background: row.category.color }} />
              </div>
            </div>
          </div>
        ))}
      {most.length > 0 ? (
        <div className="most">
          <b>Most logged</b>
          {most.map((item) => (
            <span key={item.name}>
              {item.name} {formatDuration(item.ms)}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function DayView({
  day,
  blocks,
  activities,
  onPrev,
  onNext,
  onEdit,
}: {
  day: Date;
  blocks: Block[];
  activities: Activity[];
  onPrev: () => void;
  onNext: () => void;
  onEdit: (block: Block) => void;
}) {
  const today = startOfDay(new Date());
  const subtitle = sameDay(day, today) ? "Today" : sameDay(day, addDays(today, -1)) ? "Yesterday" : "Day";
  const segments = segmentsForDay(blocks, day);
  return (
    <>
      <Switcher
        title={new Intl.DateTimeFormat("en-US", { weekday: "long", month: "short", day: "numeric" }).format(day)}
        subtitle={subtitle}
        onPrev={onPrev}
        onNext={onNext}
        nextDisabled={day.getTime() >= today.getTime()}
      />
      <SummaryStrip blocks={blocks} />
      <div className="card day-sculpture-card">
        <div className="ttl">
          <div className="a">The day, linked</div>
          <div className="b">Tap a block</div>
        </div>
        <DaySculpture blocks={blocks} activities={activities} onOpen={onEdit} />
      </div>
      <div className="card chart">
        <div className="ttl">
          <div className="a">Through the day</div>
          <div className="b">12a – 12a</div>
        </div>
        <div className="day-plot">
          {HOURS.map((hour) => {
            const top = ((hour.min - DAY_START) / DAY_SPAN) * 100;
            return (
              <div key={hour.label}>
                <div className="gl" style={{ top: `${top}%` }} />
                <div className="hr" style={{ top: `${top}%`, left: -36 }}>
                  {hour.label}
                </div>
              </div>
            );
          })}
          {segments.map((segment) => (
            <div
              key={`${segment.id}-${segment.top}`}
              className="blk"
              style={{
                top: `${segment.top}%`,
                height: `${Math.max(segment.height, 8)}%`,
                background: CATEGORY_BY_ID[segment.category].color,
              }}
            >
              {segment.height > 7 ? segment.name : ""}
            </div>
          ))}
        </div>
      </div>
      {blocks.length === 0 ? (
        <div className="empty">No blocks on this day.</div>
      ) : (
        <div className="log-card">
          {blocks
            .slice()
            .sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime())
            .map((block) => (
              <button className="log-row" type="button" key={block.id} onClick={() => onEdit(block)}>
                <span className="log-ic">
                  <BlockShape3D shape={block.shape} color={block.color} size={32} />
                </span>
                <span className="log-main">
                  <span className="name">{block.activityName}</span>
                  <span className="meta">{formatRange(block.startedAt, block.endedAt)}</span>
                  {isWalkActivity(block) && formatSteps(block.steps) ? (
                    <span className="steps">{formatSteps(block.steps)}</span>
                  ) : null}
                  {block.intention ? <span className="note">{block.intention}</span> : null}
                </span>
                <span className="log-dur">{formatDuration(blockDurationMs(block))}</span>
              </button>
            ))}
        </div>
      )}
    </>
  );
}

function ListView({
  weekStart,
  blocks,
  filter,
  onFilter,
  onPrev,
  onNext,
  onEdit,
}: {
  weekStart: Date;
  blocks: Block[];
  filter: CategoryId | "all";
  onFilter: (value: CategoryId | "all") => void;
  onPrev: () => void;
  onNext: () => void;
  onEdit: (block: Block) => void;
}) {
  const thisWeek = startOfWeek(new Date());
  const shown = blocks.filter((block) => filter === "all" || block.category === filter);
  return (
    <>
      <Switcher
        title={formatWeekRange(weekStart)}
        subtitle={sameDay(weekStart, thisWeek) ? "This week" : "Week"}
        onPrev={onPrev}
        onNext={onNext}
        nextDisabled={weekStart.getTime() >= thisWeek.getTime()}
      />
      <div className="filters">
        <button type="button" className={filter === "all" ? "on" : ""} onClick={() => onFilter("all")}>
          All
        </button>
        {CATEGORIES.map((category) => (
          <button
            key={category.id}
            type="button"
            className={filter === category.id ? "on" : ""}
            onClick={() => onFilter(category.id)}
          >
            {category.short}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <div className="empty">No blocks match this week.</div>
      ) : (
        <div className="log-card">
          {shown.map((block) => (
            <button className="log-row" type="button" key={block.id} onClick={() => onEdit(block)}>
              <span className="log-ic">
                <BlockShape3D shape={block.shape} color={block.color} size={32} />
              </span>
              <span className="log-main">
                <span className="name">{block.activityName}</span>
                <span className="meta">
                  {formatShortDate(new Date(block.startedAt))} · {formatRange(block.startedAt, block.endedAt)}
                </span>
                {isWalkActivity(block) && formatSteps(block.steps) ? (
                  <span className="steps">{formatSteps(block.steps)}</span>
                ) : null}
                {block.intention ? <span className="note">{block.intention}</span> : null}
              </span>
              <span className="log-dur">{formatDuration(blockDurationMs(block))}</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

function SummaryGauge({ blocks, totalMs, count }: { blocks: Block[]; totalMs: number; count: number }) {
  const hours = totalMs / 3600000;
  const rows = CATEGORIES.map((category) => ({
    category,
    ms: blocks.filter((block) => block.category === category.id).reduce((sum, block) => sum + blockDurationMs(block), 0),
  })).filter((row) => row.ms > 0);
  const radius = 54;
  const circumference = Math.PI * radius;
  const segments = rows.reduce<{ category: (typeof CATEGORIES)[number]; ms: number; length: number; offset: number }[]>(
    (list, row) => {
      const length = totalMs > 0 ? (row.ms / totalMs) * circumference : 0;
      const offset = list.reduce((sum, item) => sum + item.length, 0);
      list.push({ ...row, length, offset });
      return list;
    },
    [],
  );

  return (
    <div className="gauge-stage">
      <div className="gauge-card">
        <div className="pill-tag mint">THIS WEEK</div>
        <svg className="gauge-arc" viewBox="0 0 140 86" aria-hidden="true">
          <path d="M16 74 A54 54 0 0 1 124 74" fill="none" stroke="#efe8db" strokeWidth="14" strokeLinecap="round" />
          {segments.map((segment) => (
            <path
              key={segment.category.id}
              d="M16 74 A54 54 0 0 1 124 74"
              fill="none"
              stroke={segment.category.color}
              strokeWidth="14"
              strokeLinecap="butt"
              strokeDasharray={`${segment.length} ${circumference}`}
              strokeDashoffset={-segment.offset}
            />
          ))}
          <circle cx="16" cy="74" r="3" fill="#5c5852" />
        </svg>
        <div className="gauge-value">{hours >= 10 ? hours.toFixed(0) : hours.toFixed(1)}</div>
        <div className="gauge-unit">hours logged</div>
        <div className="gauge-legend">
          <span>{count} {count === 1 ? "block" : "blocks"}</span>
          {rows.slice(0, 3).map((row) => (
            <span key={row.category.id}>
              <i style={{ ["--pearl-color" as string]: row.category.color }} />
              {row.category.short}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function SummaryView({
  blocks,
  activities,
  rangeDays,
  onRange,
  weekStartKey,
  weekReflection,
  onSaveReflection,
}: {
  blocks: Block[];
  activities: Activity[];
  rangeDays: number;
  onRange: (days: number) => void;
  weekStartKey: string;
  weekReflection: string;
  onSaveReflection: (note: string) => void;
}) {
  const end = addDays(startOfDay(new Date()), 1);
  const start = addDays(end, -rangeDays);
  const inWindow = blocks.filter((block) => inRange(block, start, end));
  const t = totals(inWindow);
  const days = Array.from({ length: rangeDays }, (_, index) => addDays(start, index));
  const dayTotals = days.map((day) => {
    const mine = inWindow.filter((block) => sameDay(new Date(block.startedAt), day));
    const byCat = CATEGORIES.map((category) => ({
      category,
      ms: mine.filter((block) => block.category === category.id).reduce((sum, block) => sum + blockDurationMs(block), 0),
    }));
    return { day, total: byCat.reduce((sum, row) => sum + row.ms, 0), byCat };
  });
  const max = Math.max(1, ...dayTotals.map((day) => day.total));
  const average = t.ms / rangeDays;

  return (
    <>
      <div className="filters" style={{ marginTop: 12 }}>
        {[7, 14, 30, 90].map((daysCount) => (
          <button key={daysCount} type="button" className={rangeDays === daysCount ? "on" : ""} onClick={() => onRange(daysCount)}>
            {daysCount}D
          </button>
        ))}
      </div>
      <SummaryGauge blocks={inWindow} totalMs={t.ms} count={t.count} />
      <div className="sum">
        <div>
          <div className="v">{formatDuration(t.ms)}</div>
          <div className="k">good time</div>
        </div>
        <div>
          <div className="v">{t.count}</div>
          <div className="k">blocks logged</div>
        </div>
        <div>
          <div className="v">{formatDuration(average)}</div>
          <div className="k">a day, average</div>
        </div>
      </div>
      <div className="card chart">
        <div className="ttl">
          <div className="a">Each day</div>
          <div className="b">
            {formatShortDate(start)} – {formatShortDate(addDays(end, -1))}
          </div>
        </div>
        <div className="bars">
          {dayTotals.map((day) => (
            <div className="col" key={dayKey(day.day)} title={formatShortDate(day.day)}>
              {day.byCat.map((row) =>
                row.ms > 0 ? (
                  <i
                    key={row.category.id}
                    style={{ height: `${(row.ms / max) * 100}%`, background: row.category.color }}
                  />
                ) : null,
              )}
            </div>
          ))}
        </div>
        <div className="bars-axis">
          <span>{formatShortDate(start)}</span>
          <span>{formatShortDate(addDays(end, -1))}</span>
        </div>
        <div className="legend">
          {CATEGORIES.map((category) => (
            <span key={category.id}>
              <i style={{ ["--pearl-color" as string]: category.color }} />
              {category.name}
            </span>
          ))}
        </div>
      </div>
      <ReflectionCard key={weekStartKey} initial={weekReflection} onSave={onSaveReflection} />
      <WalkStepsSummary blocks={inWindow} />
      <div className="card bd">
        <div className="a">Last done</div>
        {CATEGORIES.map((category) => {
          const items = activities.filter((activity) => !activity.archived && activity.category === category.id);
          if (items.length === 0) return null;
          return (
            <div key={category.id} style={{ marginBottom: 10 }}>
              <div className="gh" style={{ color: category.color, display: "flex", gap: 7, alignItems: "center", fontWeight: 800, fontSize: 12, marginBottom: 6 }}>
                <i style={{ width: 9, height: 9, borderRadius: 50, background: category.color, display: "block" }} />
                {category.name}
              </div>
              {items.map((activity) => {
                const last = blocks.find((block) => block.activityId === activity.id);
                return (
                  <div className="cr" key={activity.id}>
                    <div className="ci">
                      <BlockShape3D shape={activity.shape} color={activity.color} size={28} />
                    </div>
                    <div className="mid">
                      <div className="top">
                        <span>{activity.shortName}</span>
                        <span className="m">{lastDoneLabel(last ? new Date(last.startedAt) : null, new Date())}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </>
  );
}

function WalkStepsSummary({ blocks }: { blocks: Block[] }) {
  const walks = blocks.filter((block) => isWalkActivity(block) && block.steps != null);
  if (walks.length === 0) return null;
  const total = walks.reduce((sum, block) => sum + (block.steps ?? 0), 0);
  return (
    <div className="card bd">
      <div className="a">Walks, with steps noted</div>
      <p className="walk-steps-sum">
        {formatSteps(total)} across {walks.length} {walks.length === 1 ? "walk" : "walks"}. A quiet note, not a target.
      </p>
    </div>
  );
}

function ReflectionCard({
  initial,
  onSave,
}: {
  initial: string;
  onSave: (note: string) => void;
}) {
  const [note, setNote] = useState(initial);
  const [saved, setSaved] = useState(false);

  return (
    <div className="card bd reflection">
      <div className="a">What block made you feel most alive this week?</div>
      <p>Optional. A sentence is enough. No score, just a note to yourself.</p>
      <textarea
        rows={3}
        value={note}
        maxLength={280}
        placeholder="The walk after dinner, or the call with Mom…"
        aria-label="Weekly reflection"
        onChange={(event) => {
          setNote(event.target.value.slice(0, 280));
          setSaved(false);
        }}
      />
      <button
        className="pill-btn lime"
        type="button"
        onClick={() => {
          onSave(note.trim());
          setSaved(true);
        }}
      >
        {saved ? "Saved" : "Save reflection"}
      </button>
    </div>
  );
}
