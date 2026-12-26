"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import type { CoachPick } from "@/lib/coach";
import type { Activity } from "@/lib/types";
import { BlockShape3D } from "./BlockShape3D";

export function CoachCard({
  activities,
  refreshKey,
  busy,
  hidden,
  onStart,
}: {
  activities: Activity[];
  refreshKey: string;
  busy: boolean;
  hidden: boolean;
  onStart: (activity: Activity, minutes: number) => void;
}) {
  const [pick, setPick] = useState<CoachPick | null>(null);
  const [swap, setSwap] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (hidden) return;
    let cancelled = false;
    api<{ pick: CoachPick | null }>("/api/coach/next", {
      method: "POST",
      body: JSON.stringify({ swap }),
    })
      .then((next) => {
        if (!cancelled) {
          setPick(next.pick);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not suggest a block.");
      });
    return () => {
      cancelled = true;
    };
  }, [hidden, refreshKey, swap]);

  if (hidden) return null;
  const activity = pick ? activities.find((item) => item.id === pick.activityId) ?? null : null;

  return (
    <section className="coach-card" aria-label="What's next">
      <div className="coach-kicker">What&apos;s next</div>
      {activity && pick ? (
        <div className="coach-body">
          <BlockShape3D shape={activity.shape} color={activity.color} size={52} />
          <div>
            <b>{pick.ticktickTitle || activity.name}</b>
            <p>{pick.line}</p>
          </div>
        </div>
      ) : (
        <p className="coach-wait">{error ?? "Looking for one good next block…"}</p>
      )}
      <div className="coach-actions">
        <button
          className="coach-start"
          type="button"
          disabled={busy || !activity || !pick}
          onClick={() => {
            if (activity && pick) onStart(activity, pick.minutes);
          }}
        >
          Start
        </button>
        <button className="coach-swap" type="button" disabled={busy} onClick={() => setSwap((value) => value + 1)}>
          Swap
        </button>
      </div>
    </section>
  );
}
