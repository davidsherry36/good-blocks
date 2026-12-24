"use client";

import { blockDurationMs, formatDuration, timerElapsedMs } from "@/lib/time";
import type { Activity, Block, Timer } from "@/lib/types";
import { BlockShape3D } from "./BlockShape3D";

export function TodayStack({
  blocks,
  activities,
  timer,
  now,
}: {
  blocks: Block[];
  activities: Activity[];
  timer: Timer | null;
  now: number;
}) {
  const pieces = [...blocks]
    .slice()
    .sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime())
    .map((block) => {
      const activity = activities.find((item) => item.id === block.activityId);
      return {
        id: block.id,
        name: block.shortName,
        shape: block.shape || activity?.shape || "cube",
        color: block.color || activity?.color || "#C4785A",
        minutes: Math.max(8, Math.round(blockDurationMs(block) / 60000)),
        building: false,
      };
    });

  if (timer) {
    const activity = activities.find((item) => item.id === timer.activityId);
    pieces.push({
      id: "live",
      name: timer.shortName,
      shape: timer.shape || activity?.shape || "cube",
      color: timer.color || activity?.color || "#C4785A",
      minutes: Math.max(8, Math.round(timerElapsedMs(timer, now) / 60000)),
      building: true,
    });
  }

  return (
    <section className="today-stack" aria-label="Today's Stack">
      <div className="today-stack-head">
        <div className="today-stack-kicker">Today&apos;s Stack</div>
        <div className="today-stack-meta">
          {pieces.length === 0 ? "The day is still open." : `${pieces.length} ${pieces.length === 1 ? "block" : "blocks"}`}
        </div>
      </div>
      <div className="today-stack-stage">
        {pieces.length === 0 ? (
          <div className="today-stack-empty">
            <BlockShape3D shape="cube" color="#D8C4A0" size={54} />
          </div>
        ) : (
          <div className="today-stack-row">
            {pieces.map((piece, index) => (
              <div
                key={piece.id}
                className={`today-stack-piece${piece.building ? " building" : ""}`}
                style={{ ["--stack-i" as string]: index, height: `${Math.min(92, 36 + piece.minutes)}px` }}
                title={`${piece.name} · ${formatDuration(piece.minutes * 60000)}`}
              >
                <BlockShape3D shape={piece.shape} color={piece.color} size={Math.min(64, 34 + piece.minutes / 2)} building={piece.building} />
              </div>
            ))}
          </div>
        )}
        <div className="today-stack-plinth" />
      </div>
    </section>
  );
}
