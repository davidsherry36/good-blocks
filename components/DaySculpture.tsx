"use client";

import { useMemo, useState } from "react";
import { formatSteps, isWalkActivity } from "@/lib/catalog";
import { resolveShape } from "@/lib/shapes";
import { blockDurationMs, formatDuration, formatRange, timerElapsedMs } from "@/lib/time";
import type { Activity, Block, Timer } from "@/lib/types";
import { BlockShape3D, CeramicPearl } from "./BlockShape3D";

type Piece = {
  id: string;
  name: string;
  shape: string;
  color: string;
  minutes: number;
  range: string;
  note: string;
  ticktickTitle: string | null;
  steps: number | null;
  walk: boolean;
  building: boolean;
  block: Block | null;
  span: 1 | 2;
};

export function DaySculpture({
  blocks,
  activities,
  intentions = [],
  timer,
  now,
  onOpen,
  onActivate,
  onRemoveIntention,
  onReorderIntentions,
}: {
  blocks: Block[];
  activities: Activity[];
  intentions?: Activity[];
  timer?: Timer | null;
  now?: number;
  onOpen?: (block: Block) => void;
  onActivate?: (activity: Activity) => void;
  onRemoveIntention?: (activityId: string) => void;
  onReorderIntentions?: (activityIds: string[]) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const pieces = useMemo(() => {
    const next: Piece[] = [...blocks]
      .slice()
      .sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime())
      .map((block) => {
        const activity = activities.find((item) => item.id === block.activityId);
        const shape = resolveShape(block.shape || activity?.shape || "cube");
        return {
          id: block.id,
          name: block.ticktickTitle || block.activityName,
          shape,
          color: block.color || activity?.color || "#9FDCD5",
          minutes: Math.max(8, Math.round(blockDurationMs(block) / 60000)),
          range: formatRange(block.startedAt, block.endedAt),
          note: block.intention,
          ticktickTitle: block.ticktickTitle,
          steps: block.steps,
          walk: isWalkActivity(block),
          building: false,
          block,
          span: 1,
        };
      });
    if (timer && now != null) {
      const activity = activities.find((item) => item.id === timer.activityId);
      const shape = resolveShape(timer.shape || activity?.shape || "cube");
      next.push({
        id: "live",
        name: timer.ticktickTitle || timer.activityName,
        shape,
        color: timer.color || activity?.color || "#9FDCD5",
        minutes: Math.max(8, Math.round(timerElapsedMs(timer, now) / 60000)),
        range: "Timing now",
        note: timer.intention,
        ticktickTitle: timer.ticktickTitle,
        steps: null,
        walk: isWalkActivity(timer),
        building: true,
        block: null,
        span: 1,
      });
    }
    return next;
  }, [activities, blocks, now, timer]);

  const active = pieces.find((piece) => piece.id === selected) ?? null;

  return (
    <div className="day-sculpture">
      <div className="day-tray">
        <div className="day-tray-well">
          {pieces.length === 0 && intentions.length === 0 ? (
            <div className="day-tray-empty">
              {Array.from({ length: 4 }, (_, index) => (
                <i key={index} className="day-tray-slot" />
              ))}
            </div>
          ) : (
            <div className="day-tray-grid">
              {intentions.map((activity, index) => (
                <div
                  key={`plan-${activity.id}`}
                  className="day-sculpture-piece planned"
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.setData("text/intention-id", activity.id);
                    event.dataTransfer.effectAllowed = "move";
                  }}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    const moving = event.dataTransfer.getData("text/intention-id");
                    if (!moving || !onReorderIntentions) return;
                    const ids = intentions.map((item) => item.id).filter((id) => id !== moving);
                    const at = ids.indexOf(activity.id);
                    ids.splice(at < 0 ? ids.length : at, 0, moving);
                    onReorderIntentions(ids);
                  }}
                >
                  <button
                    type="button"
                    className="planned-hit"
                    aria-label={`Start planned ${activity.name}`}
                    onClick={() => onActivate?.(activity)}
                  >
                    <BlockShape3D shape={activity.shape} color={activity.color} size={index === 0 ? 72 : 72} shadow={false} />
                  </button>
                  <button
                    type="button"
                    className="planned-remove"
                    aria-label={`Remove ${activity.name} from today`}
                    onClick={() => onRemoveIntention?.(activity.id)}
                  >
                    ×
                  </button>
                </div>
              ))}
              {pieces.map((piece, index) => (
                <button
                  key={piece.id}
                  type="button"
                  className={`day-sculpture-piece${piece.span === 2 ? " span-2" : ""}${piece.building ? " settling" : ""}${selected === piece.id ? " on" : ""}`}
                  aria-label={`${piece.name}, ${formatDuration(piece.minutes * 60000)}`}
                  onClick={() => setSelected((current) => (current === piece.id ? null : piece.id))}
                >
                  <BlockShape3D
                    shape={piece.shape}
                    color={piece.color}
                    size={piece.span === 2 ? 92 : 72}
                    building={piece.building}
                    shadow={false}
                  />
                  {index > 0 && index % 4 === 0 ? (
                    <span className="day-sculpture-pearl">
                      <CeramicPearl size={11} />
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      {active ? (
        <div className="day-sculpture-chip">
          <b>{active.name}</b>
          <span>
            {active.range} · {formatDuration(active.minutes * 60000)}
          </span>
          {active.ticktickTitle && active.block ? <span>{active.block.activityName}</span> : null}
          {active.walk && formatSteps(active.steps) ? <span>{formatSteps(active.steps)}</span> : null}
          {active.note ? <em className="piece-note">{active.note}</em> : null}
          {active.block && onOpen ? (
            <button type="button" onClick={() => onOpen(active.block!)}>
              Edit
            </button>
          ) : null}
        </div>
      ) : intentions.length > 0 ? (
        <p className="day-sculpture-hint">Outlined pieces are plans. Tap one to start it.</p>
      ) : pieces.length > 0 ? (
        <p className="day-sculpture-hint">Tap a piece to read it.</p>
      ) : (
        <p className="day-sculpture-hint">The tray is waiting for the first block.</p>
      )}
    </div>
  );
}
