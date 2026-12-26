"use client";

import { useMemo, useState } from "react";
import { formatSteps, isWalkActivity } from "@/lib/catalog";
import { blockDurationMs, dayKey, formatDuration, formatRange, formatShortDate, sameDay } from "@/lib/time";
import type { Block } from "@/lib/types";
import { StoneCairn } from "./StoneCairn";
import { StoneMark } from "./StoneMark";

export function CeramicTower({
  blocks,
  onOpen,
}: {
  blocks: Block[];
  onOpen?: (block: Block) => void;
}) {
  const ordered = useMemo(() => {
    return [...blocks].sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime());
  }, [blocks]);

  const days = useMemo(() => {
    const keys = [...new Set(blocks.map((block) => dayKey(new Date(block.startedAt))))].sort();
    return keys;
  }, [blocks]);

  const [replay, setReplay] = useState(0);
  const [scrub, setScrub] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const visible = scrub
    ? ordered.filter((block) => dayKey(new Date(block.startedAt)) <= scrub)
    : ordered;
  const active = visible.find((block) => block.id === selected) ?? null;
  const towerHeight = Math.max(280, 72 + visible.length * 36);

  return (
    <section className="ceramic-tower" aria-label="Ceramic tower">
      <div className="ceramic-tower-head">
        <div>
          <div className="ceramic-tower-kicker">The week, rising</div>
          <p>Each piece settles onto the one below.</p>
        </div>
        <button
          className="pill-btn"
          type="button"
          onClick={() => {
            setScrub(null);
            setReplay((value) => value + 1);
          }}
        >
          Replay growth
        </button>
      </div>

      <div
        className="ceramic-tower-stage"
        style={{ height: towerHeight }}
        onClick={(event) => {
          const hits = visible
            .map((block) => {
              const node = event.currentTarget.querySelector(`[data-block="${block.id}"]`);
              if (!(node instanceof HTMLElement)) return null;
              const rect = node.getBoundingClientRect();
              if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
                return null;
              }
              return { id: block.id, z: Number(getComputedStyle(node).zIndex) || 0 };
            })
            .filter((item): item is { id: string; z: number } => Boolean(item))
            .sort((a, b) => b.z - a.z);
          if (hits[0]) setSelected((current) => (current === hits[0]!.id ? null : hits[0]!.id));
        }}
      >
        <div className="ceramic-tower-cast" />
        <div className="ceramic-tower-plinth">
          <i />
        </div>
        {visible.length === 0 ? (
          <div className="ceramic-tower-empty">
            <StoneMark stone="focus" width={96} />
          </div>
        ) : (
          <StoneCairn
            width={280}
            height={towerHeight - 24}
            seed={replay}
            pieces={[...visible]
              .sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime())
              .map((block) => ({
                id: block.id,
                stone: block.shape,
                label: `${block.activityName}, ${formatDuration(blockDurationMs(block))}`,
              }))}
            selectedId={selected}
            onSelect={(id) => setSelected((current) => (current === id ? null : id))}
          />
        )}
      </div>

      {days.length > 1 ? (
        <div className="ceramic-tower-scrub" role="tablist" aria-label="Build the tower day by day">
          <button
            type="button"
            className={scrub == null ? "on" : ""}
            onClick={() => {
              setScrub(null);
              setSelected(null);
            }}
          >
            All
          </button>
          {days.map((key) => (
            <button
              key={key}
              type="button"
              className={scrub === key ? "on" : ""}
              onClick={() => {
                setScrub(key);
                setSelected(null);
              }}
            >
              {formatShortDate(new Date(`${key}T12:00:00`))}
            </button>
          ))}
        </div>
      ) : null}

      {active ? (
        <div className="day-sculpture-chip">
          <b>{active.ticktickTitle || active.activityName}</b>
          <span>
            {formatShortDate(new Date(active.startedAt))} · {formatRange(active.startedAt, active.endedAt)} ·{" "}
            {formatDuration(blockDurationMs(active))}
          </span>
          {active.ticktickTitle ? <span>{active.activityName}</span> : null}
          {isWalkActivity(active) && formatSteps(active.steps) ? <span>{formatSteps(active.steps)}</span> : null}
          {active.intention ? <em className="piece-note">{active.intention}</em> : null}
          {onOpen ? (
            <button type="button" onClick={() => onOpen(active)}>
              Edit
            </button>
          ) : null}
        </div>
      ) : (
        <p className="day-sculpture-hint">Tap a piece to read it.</p>
      )}
    </section>
  );
}

export function WeekSkyline({
  days,
  blocks,
  today,
  selectedDay,
  onSelectDay,
}: {
  days: Date[];
  blocks: Block[];
  today: Date;
  selectedDay: string | null;
  onSelectDay: (key: string | null) => void;
}) {
  return (
    <section className="week-skyline" aria-label="Week skyline">
      <div className="ceramic-tower-head">
        <div>
          <div className="ceramic-tower-kicker">Seven-day skyline</div>
          <p>Each day rises on the same cream line.</p>
        </div>
      </div>
      <div className="week-skyline-row">
        {days.map((day) => {
          const key = dayKey(day);
          const mine = blocks
            .filter((block) => sameDay(new Date(block.startedAt), day))
            .sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime());
          return (
            <button
              key={key}
              type="button"
              className={`week-skyline-day${selectedDay === key ? " on" : ""}${sameDay(day, today) ? " today" : ""}`}
              onClick={() => onSelectDay(selectedDay === key ? null : key)}
              aria-label={`${new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(day)}, ${mine.length} blocks`}
            >
              <span className="week-skyline-stack" style={{ height: Math.min(196, Math.max(72, 36 + mine.length * 16)) }}>
                {mine.length > 0 ? (
                  <StoneCairn
                    width={44}
                    height={Math.min(188, Math.max(64, 28 + mine.length * 16))}
                    pieces={mine.map((block) => ({ id: block.id, stone: block.shape, label: block.activityName }))}
                  />
                ) : null}
              </span>
              <span className="week-skyline-label">
                {new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(day)}
              </span>
            </button>
          );
        })}
      </div>
      <div className="week-skyline-base" />
    </section>
  );
}
