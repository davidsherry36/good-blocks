"use client";

import { useMemo, useState } from "react";
import { formatSteps, isWalkActivity } from "@/lib/catalog";
import { resolveShape, shapeFootprint } from "@/lib/shapes";
import { blockDurationMs, dayKey, formatDuration, formatRange, formatShortDate, sameDay } from "@/lib/time";
import type { Block } from "@/lib/types";
import { BlockShape3D, CeramicPearl } from "./BlockShape3D";

const GROUND: Record<string, number> = {
  slab: 6,
  pair: 6,
  cube: 5,
  steps: 5,
  "l-block": 5,
  capsule: 4,
  cylinder: 3,
  wedge: 3,
  quarter: 3,
  pillar: 2,
  arch: 1,
  dome: 1,
};

function pieceSize(count: number): number {
  if (count <= 5) return 62;
  if (count <= 12) return 52;
  if (count <= 22) return 44;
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
      const ground = (GROUND[resolveShape(b.shape)] ?? 3) - (GROUND[resolveShape(a.shape)] ?? 3);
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
  const unit = pieceSize(Math.max(1, visible.length));
  const chronoIndex = new Map(
    [...visible]
      .sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime())
      .map((block, index) => [block.id, index]),
  );
  const active = visible.find((block) => block.id === selected) ?? null;

  const columns = visible.length > 10 ? 2 : 1;
  const placed = useMemo(() => {
    const next: { block: Block; w: number; h: number; bottom: number; left: number; z: number }[] = [];
    const cursors = Array.from({ length: columns }, () => 32);
    visible.forEach((block, index) => {
      const foot = shapeFootprint(block.shape);
      const minutes = Math.max(8, Math.round(blockDurationMs(block) / 60000));
      const scale = Math.min(1.08, Math.max(0.92, 0.9 + minutes / 280));
      const w = Math.round(unit * Math.min(1.35, foot.w) * scale);
      const h = Math.round(unit * Math.min(1.2, foot.h) * scale);
      const col = index % columns;
      const left = columns === 1 ? -w / 2 : col === 0 ? -w - 3 : 3;
      next.push({ block, w, h, bottom: cursors[col]!, left, z: index + 2 });
      cursors[col] = cursors[col]! + Math.round(h * 0.62);
    });
    return next;
  }, [columns, unit, visible]);

  const towerTop = placed.reduce((max, piece) => Math.max(max, piece.bottom + piece.h), unit);
  const towerHeight = Math.max(196, towerTop + 36);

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
            <BlockShape3D shape="cube" color="#E4D2B0" size={72} />
          </div>
        ) : (
          placed.map((piece) => (
            <button
              key={`${replay}-${scrub ?? "all"}-${piece.block.id}`}
              type="button"
              data-block={piece.block.id}
              className={`ceramic-tower-piece${selected === piece.block.id ? " on" : ""}`}
              style={{
                width: piece.w,
                height: piece.h,
                bottom: piece.bottom,
                left: `calc(50% + ${piece.left}px)`,
                transform: "none",
                zIndex: selected === piece.block.id ? 80 : piece.z,
                animationDelay: `${(chronoIndex.get(piece.block.id) ?? 0) * 70}ms`,
              }}
              aria-label={`${piece.block.activityName}, ${formatDuration(blockDurationMs(piece.block))}`}
              onClick={(event) => {
                event.stopPropagation();
                setSelected((current) => (current === piece.block.id ? null : piece.block.id));
              }}
            >
              <BlockShape3D shape={piece.block.shape} color={piece.block.color} width={piece.w} height={piece.h} shadow={false} />
            </button>
          ))
        )}
        {placed.length > 1
          ? placed.slice(0, -1).map((piece, index) => (
              <span
                key={`pearl-${piece.block.id}`}
                className="ceramic-tower-pearl"
                style={{
                  left: `calc(50% + ${piece.left + piece.w / 2 - 6}px)`,
                  bottom: piece.bottom + piece.h * 0.58,
                  zIndex: 70,
                }}
              >
                <CeramicPearl size={index % 3 === 0 ? 13 : 11} />
              </span>
            ))
          : null}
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
          const unit = mine.length > 8 ? 16 : mine.length > 5 ? 20 : mine.length > 3 ? 24 : 28;
          const cols = mine.length > 8 ? 2 : 1;
          const step = Math.round(unit * 0.62);
          const rows = Math.ceil(mine.length / cols);
          const pieces = mine.map((block, index) => {
            const foot = shapeFootprint(block.shape);
            const w = Math.round(unit * Math.min(1.2, foot.w));
            const h = Math.round(unit * Math.min(1.15, foot.h));
            const col = index % cols;
            const row = Math.floor(index / cols);
            return { block, w, h, bottom: 8 + row * step, shift: cols === 1 ? 0 : col === 0 ? -w / 2 - 1 : w / 2 + 1 };
          });
          const stackH = 8 + rows * step;
          return (
            <button
              key={key}
              type="button"
              className={`week-skyline-day${selectedDay === key ? " on" : ""}${sameDay(day, today) ? " today" : ""}`}
              onClick={() => onSelectDay(selectedDay === key ? null : key)}
              aria-label={`${new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(day)}, ${mine.length} blocks`}
            >
              <span className="week-skyline-stack" style={{ height: Math.max(58, stackH + unit) }}>
                {pieces.map((piece) => (
                  <span
                    key={piece.block.id}
                    className="week-skyline-piece"
                    style={{
                      bottom: piece.bottom,
                      zIndex: piece.bottom,
                      width: piece.w,
                      height: piece.h,
                      marginLeft: piece.shift,
                    }}
                  >
                    <BlockShape3D
                      shape={piece.block.shape}
                      color={piece.block.color}
                      width={piece.w}
                      height={piece.h}
                      shadow={false}
                    />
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
