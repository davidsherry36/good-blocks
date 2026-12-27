"use client";

import { formatSteps, isWalkActivity } from "@/lib/catalog";
import { blockDurationMs, dayKey, formatDuration, formatRange, formatShortDate, sameDay } from "@/lib/time";
import type { Activity, Block } from "@/lib/types";
import { BlockShape3D } from "./BlockShape3D";
import { DaySculpture } from "./DaySculpture";

export function LogView({
  blocks,
  activities,
  onEdit,
  onBack,
}: {
  blocks: Block[];
  activities: Activity[];
  onEdit: (block: Block) => void;
  onBack?: () => void;
}) {
  const now = new Date();
  const groups = new Map<string, Block[]>();
  for (const block of blocks) {
    const key = dayKey(new Date(block.startedAt));
    const list = groups.get(key) ?? [];
    list.push(block);
    groups.set(key, list);
  }

  return (
    <div className="screen">
      <div className="page-hdr">
        {onBack ? (
          <button className="text-back" type="button" onClick={onBack}>
            Today
          </button>
        ) : null}
        <div className="page-title">Log</div>
      </div>
      {blocks.length === 0 ? (
        <div className="empty">Nothing logged yet. When you time or save a block, it will show up here.</div>
      ) : (
        [...groups.entries()].map(([key, items]) => {
          const date = new Date(items[0]!.startedAt);
          const yesterday = new Date(now);
          yesterday.setDate(now.getDate() - 1);
          const label = sameDay(date, now) ? "Today" : sameDay(date, yesterday) ? "Yesterday" : formatShortDate(date);
          return (
            <section key={key}>
              <div className="log-day">{label}</div>
              <div className="card day-sculpture-card log-sculpture">
                <DaySculpture blocks={items} activities={activities} onOpen={onEdit} />
              </div>
              <div className="log-card">
                {items.map((block) => (
                  <button className="log-row" type="button" key={block.id} onClick={() => onEdit(block)}>
                    <span className="log-ic">
                      <BlockShape3D shape={block.shape} color={block.color} size={32} />
                    </span>
                    <span className="log-main">
                      <span className="name">{block.ticktickTitle || block.activityName}</span>
                      <span className="meta">
                        {block.ticktickTitle ? `${block.activityName} · ` : ""}
                        {formatRange(block.startedAt, block.endedAt)}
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
            </section>
          );
        })
      )}
    </div>
  );
}
