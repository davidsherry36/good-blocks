"use client";

import type { Activity, Block, Timer } from "@/lib/types";
import { DaySculpture } from "./DaySculpture";

export function TodayStack({
  blocks,
  activities,
  timer,
  now,
  onOpen,
}: {
  blocks: Block[];
  activities: Activity[];
  timer: Timer | null;
  now: number;
  onOpen?: (block: Block) => void;
}) {
  const count = blocks.length + (timer ? 1 : 0);
  return (
    <section className="today-stack" aria-label="Today's Stack">
      <div className="today-stack-head">
        <div className="today-stack-kicker">Today&apos;s Stack</div>
        <div className="today-stack-meta">
          {count === 0 ? "The day is still open." : `${count} ${count === 1 ? "block" : "blocks"}`}
        </div>
      </div>
      <DaySculpture blocks={blocks} activities={activities} timer={timer} now={now} onOpen={onOpen} />
    </section>
  );
}
