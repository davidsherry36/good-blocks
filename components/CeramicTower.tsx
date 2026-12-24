"use client";

import { useMemo, useState } from "react";
import { formatSteps, isWalkActivity } from "@/lib/catalog";
import { blockDurationMs, dayKey, formatDuration, formatRange, formatShortDate, sameDay } from "@/lib/time";
import type { Block } from "@/lib/types";
import { BlockShape3D } from "./BlockShape3D";

const GROUND: Record<string, number> = {
  monolith: 6,
  cube: 6,
  "double-block": 5,
  step: 5,
  "l-block": 5,
  bridge: 4,
  cylinder: 3,
  capsule: 3,
  prism: 2,
  wedge: 2,
  arch: 1,
  dome: 1,
};

function pieceSize(count: number): number {
  if (count <= 6) return 68;
  if (count <= 12) return 58;
  if (count <= 22) return 50;
  if (count <= 36) return 46;
  return 38;
}

export function CeramicTower({
  blocks,
  onOpen,
}: {
  blocks: Block[];
  onOpen?: (block: Block) => void;
}) {
  const ordered = useMemo(() => {
    return [...blocks].sort((a, b) => {
      const ground = (GROUND[b.shape] ?? 3) - (GROUND[a.shape] ?? 3);
      if (ground !== 0) return ground;
      return new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime();
    });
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
  const size = pieceSize(Math.max(1, visible.length));
  const step = Math.round(size * 0.52);
  const chronoIndex = new Map(
    [...visible]
      .sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime())
      .map((block, index) => [block.id, index]),
  );
  const active = visible.find((block) => block.id === selected) ?? null;
  const towerHeight = Math.max(168, 48 + Math.max(visible.length, 1) * step + size);

  return (
    <section className="ceramic-tower" aria-label="Ceramic tower">
      <div className="ceramic-tower-head">
        <div>
          <div className="ceramic-tower-kicker">The week, rising</div>
          <p>Each block settles into the tower.</p>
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
            <BlockShape3D shape="cube" color="#D8C4A0" size={72} />
          </div>
        ) : (
          visible.map((block) => {
            const index = visible.findIndex((item) => item.id === block.id);
            const minutes = Math.max(8, Math.round(blockDurationMs(block) / 60000));
            const wide = (GROUND[block.shape] ?? 3) >= 5;
            const scale = (wide ? 1.06 : 0.96) * Math.min(1.08, Math.max(0.9, 0.88 + minutes / 240));
            const bottom = 28 + index * step;
            const drift = ((index % 5) - 2) * 3;
            return (
              <button
                key={`${replay}-${scrub ?? "all"}-${block.id}`}
                type="button"
                data-block={block.id}
                className={`ceramic-tower-piece${selected === block.id ? " on" : ""}`}
                style={{
                  width: size * scale,
                  height: size * scale,
                  bottom,
                  marginLeft: drift,
                  zIndex: selected === block.id ? 80 : index + 2,
                  animationDelay: `${(chronoIndex.get(block.id) ?? 0) * 80}ms`,
                }}
                aria-label={`${block.activityName}, ${formatDuration(blockDurationMs(block))}`}
                onClick={(event) => {
                  event.stopPropagation();
                  setSelected((current) => (current === block.id ? null : block.id));
                }}
              >
                <BlockShape3D shape={block.shape} color={block.color} size={Math.round(size * scale)} shadow={false} />
              </button>
            );
          })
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
          <b>{active.activityName}</b>
          <span>
            {formatShortDate(new Date(active.startedAt))} · {formatRange(active.startedAt, active.endedAt)} ·{" "}
            {formatDuration(blockDurationMs(active))}
          </span>
          {isWalkActivity(active) && formatSteps(active.steps) ? <span>{formatSteps(active.steps)}</span> : null}
          {active.intention ? <em>{active.intention}</em> : null}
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
          <p>Each day rises on the same stone line.</p>
        </div>
      </div>
      <div className="week-skyline-row">
        {days.map((day) => {
          const key = dayKey(day);
          const mine = blocks
            .filter((block) => sameDay(new Date(block.startedAt), day))
            .sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime());
          const size = mine.length > 5 ? 22 : mine.length > 3 ? 26 : 30;
          const step = Math.round(size * 0.48);
          return (
            <button
              key={key}
              type="button"
              className={`week-skyline-day${selectedDay === key ? " on" : ""}${sameDay(day, today) ? " today" : ""}`}
              onClick={() => onSelectDay(selectedDay === key ? null : key)}
              aria-label={`${new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(day)}, ${mine.length} blocks`}
            >
              <span className="week-skyline-stack" style={{ height: Math.max(54, 18 + mine.length * step + size) }}>
                {mine.map((block, index) => (
                  <span
                    key={block.id}
                    className="week-skyline-piece"
                    style={{ bottom: index * step, zIndex: index + 1 }}
                  >
                    <BlockShape3D shape={block.shape} color={block.color} size={size} shadow={false} />
                  </span>
                ))}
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
