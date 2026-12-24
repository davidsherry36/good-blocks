"use client";

import { CATEGORY_BY_ID } from "@/lib/catalog";
import { blockDurationMs, dayKey, formatDuration, formatRange, formatShortDate, sameDay } from "@/lib/time";
import type { Block } from "@/lib/types";
import { ActivityIcon } from "./Icons";

export function LogView({ blocks, onEdit }: { blocks: Block[]; onEdit: (block: Block) => void }) {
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
              <div className="log-card">
                {items.map((block) => (
                  <button className="log-row" type="button" key={block.id} onClick={() => onEdit(block)}>
                    <span
                      className="log-ic"
                      style={{
                        background: CATEGORY_BY_ID[block.category].tint,
                        color: CATEGORY_BY_ID[block.category].color,
                      }}
                    >
                      <ActivityIcon name={block.icon} size={18} />
                    </span>
                    <span className="log-main">
                      <span className="name">{block.activityName}</span>
                      <span className="meta">{formatRange(block.startedAt, block.endedAt)}</span>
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
