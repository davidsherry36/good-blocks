"use client";

import { useMemo, useState } from "react";
import { blockDurationMs, formatDuration, formatRange, timerElapsedMs } from "@/lib/time";
import type { Activity, Block, Timer } from "@/lib/types";
import { BlockShape3D } from "./BlockShape3D";

type Piece = {
  id: string;
  name: string;
  shape: string;
  color: string;
  minutes: number;
  range: string;
  note: string;
  building: boolean;
  block: Block | null;
};

function pieceSize(count: number, minutes: number): number {
  const base = count <= 1 ? 104 : count <= 4 ? 96 : count <= 6 ? 84 : 72;
  const volume = Math.min(8, Math.max(-6, (minutes - 30) / 6));
  return Math.round(Math.min(104, Math.max(72, base + volume)));
}

function layout(count: number, size: number) {
  const cols = count <= 1 ? 1 : count <= 4 ? 2 : 3;
  const stepX = size * 0.64;
  const stepY = size * 0.50;
  return Array.from({ length: count }, (_, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    return {
      x: 16 + col * stepX + row * 6,
      y: 8 + row * stepY + col * 6,
      z: row * 8 + col + 1,
    };
  });
}

export function DaySculpture({
  blocks,
  activities,
  timer,
  now,
  onOpen,
}: {
  blocks: Block[];
  activities: Activity[];
  timer?: Timer | null;
  now?: number;
  onOpen?: (block: Block) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const pieces = useMemo(() => {
    const next: Piece[] = [...blocks]
      .slice()
      .sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime())
      .map((block) => {
        const activity = activities.find((item) => item.id === block.activityId);
        return {
          id: block.id,
          name: block.activityName,
          shape: block.shape || activity?.shape || "cube",
          color: block.color || activity?.color || "#C4785A",
          minutes: Math.max(8, Math.round(blockDurationMs(block) / 60000)),
          range: formatRange(block.startedAt, block.endedAt),
          note: block.intention,
          building: false,
          block,
        };
      });
    if (timer && now != null) {
      const activity = activities.find((item) => item.id === timer.activityId);
      next.push({
        id: "live",
        name: timer.activityName,
        shape: timer.shape || activity?.shape || "cube",
        color: timer.color || activity?.color || "#C4785A",
        minutes: Math.max(8, Math.round(timerElapsedMs(timer, now) / 60000)),
        range: "Timing now",
        note: timer.intention,
        building: true,
        block: null,
      });
    }
    return next;
  }, [activities, blocks, now, timer]);

  const size = pieceSize(Math.max(1, pieces.length), pieces[0]?.minutes ?? 30);
  const spots = layout(pieces.length, size);
  const width = pieces.length === 0 ? 220 : Math.max(...spots.map((spot) => spot.x + size)) + 18;
  const height = pieces.length === 0 ? 150 : Math.max(...spots.map((spot) => spot.y + size)) + 28;
  const active = pieces.find((piece) => piece.id === selected) ?? null;

  return (
    <div className="day-sculpture">
      <div className="day-sculpture-stage" style={{ width, height }}>
        <div className="day-sculpture-plinth" />
        {pieces.length === 0 ? (
          <div className="day-sculpture-empty">
            <BlockShape3D shape="cube" color="#D8C4A0" size={88} />
          </div>
        ) : (
          pieces.map((piece, index) => {
            const spot = spots[index]!;
            const tall = Math.min(1.12, Math.max(0.88, 0.84 + piece.minutes / 220));
            return (
              <button
                key={piece.id}
                type="button"
                className={`day-sculpture-piece${piece.building ? " settling" : ""}${selected === piece.id ? " on" : ""}`}
                style={{
                  left: spot.x,
                  top: spot.y,
                  width: size,
                  height: size * tall,
                  zIndex: selected === piece.id ? 40 : spot.z,
                }}
                aria-label={`${piece.name}, ${formatDuration(piece.minutes * 60000)}`}
                onClick={() => setSelected((current) => (current === piece.id ? null : piece.id))}
              >
                <span className="day-sculpture-ao" />
                <BlockShape3D shape={piece.shape} color={piece.color} size={size} building={piece.building} shadow={false} />
              </button>
            );
          })
        )}
      </div>
      {active ? (
        <div className="day-sculpture-chip">
          <b>{active.name}</b>
          <span>
            {active.range} · {formatDuration(active.minutes * 60000)}
          </span>
          {active.note ? <em>{active.note}</em> : null}
          {active.block && onOpen ? (
            <button type="button" onClick={() => onOpen(active.block!)}>
              Edit
            </button>
          ) : null}
        </div>
      ) : pieces.length > 0 ? (
        <p className="day-sculpture-hint">Tap a block to read it.</p>
      ) : null}
    </div>
  );
}
