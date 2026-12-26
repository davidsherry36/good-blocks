"use client";

import type { Activity, Block, Timer } from "@/lib/types";
import { DaySculpture } from "./DaySculpture";

export function TodayStack({
  blocks,
  activities,
  intentions,
  timer,
  now,
  onOpen,
  onActivate,
  onRemoveIntention,
  onReorderIntentions,
  onDropActivity,
  onPlan,
}: {
  blocks: Block[];
  activities: Activity[];
  intentions: string[];
  timer: Timer | null;
  now: number;
  onOpen?: (block: Block) => void;
  onActivate: (activity: Activity) => void;
  onRemoveIntention: (activityId: string) => void;
  onReorderIntentions: (activityIds: string[]) => void;
  onDropActivity: (activityId: string) => void;
  onPlan: () => void;
}) {
  const planned = intentions
    .map((id) => activities.find((activity) => activity.id === id && !activity.archived))
    .filter((activity): activity is Activity => activity != null && activity.id !== timer?.activityId);
  const count = blocks.length + (timer ? 1 : 0);
  return (
    <section
      className="today-stack"
      aria-label="Today's Stack"
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
      }}
      onDrop={(event) => {
        event.preventDefault();
        const activityId = event.dataTransfer.getData("text/activity-id");
        if (activityId) onDropActivity(activityId);
      }}
    >
      <div className="today-stack-head">
        <div className="today-stack-kicker">Today&apos;s Stack</div>
        <div className="today-stack-meta">
          {count === 0 && planned.length === 0
            ? "The day is still open."
            : `${count} done${planned.length ? ` · ${planned.length} planned` : ""}`}
        </div>
      </div>
      <DaySculpture
        blocks={blocks}
        activities={activities}
        intentions={planned}
        timer={timer}
        now={now}
        onOpen={onOpen}
        onActivate={onActivate}
        onRemoveIntention={onRemoveIntention}
        onReorderIntentions={onReorderIntentions}
      />
      <button className="stack-plan" type="button" onClick={onPlan}>
        Plan a block
      </button>
    </section>
  );
}
