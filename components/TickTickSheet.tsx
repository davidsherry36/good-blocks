"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import { defaultMinutesFor, targetFromMinutes } from "@/lib/catalog";
import type { TickTickStatus, TickTickTask } from "@/lib/ticktick";
import type { Activity, TargetMinutes } from "@/lib/types";
import { CloseIcon } from "./Icons";

function dueLabel(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function TickTickSheet({
  activities,
  busy,
  onClose,
  onStart,
}: {
  activities: Activity[];
  busy: boolean;
  onClose: () => void;
  onStart: (activityId: string, target: TargetMinutes, task: TickTickTask) => void;
}) {
  const [status, setStatus] = useState<TickTickStatus | null>(null);
  const [tasks, setTasks] = useState<TickTickTask[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [picked, setPicked] = useState<TickTickTask | null>(null);
  const visible = activities.filter((activity) => !activity.archived);
  const ticktickActivity = visible.find((activity) => activity.slug === "ticktick-task") ?? visible[0] ?? null;

  async function load(refreshTasks = true) {
    setLoading(true);
    setError(null);
    try {
      const next = await api<TickTickStatus>("/api/ticktick/status");
      setStatus(next);
      if (next.connected && refreshTasks) {
        const listed = await api<{ tasks: TickTickTask[] }>("/api/ticktick/tasks");
        setTasks(listed.tasks);
      } else if (!next.connected) {
        setTasks([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load TickTick.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    api<TickTickStatus>("/api/ticktick/status")
      .then(async (next) => {
        if (cancelled) return;
        setStatus(next);
        if (!next.connected) {
          setTasks([]);
          return;
        }
        const listed = await api<{ tasks: TickTickTask[] }>("/api/ticktick/tasks");
        if (!cancelled) setTasks(listed.tasks);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load TickTick.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return tasks;
    return tasks.filter((task) => `${task.title} ${task.projectName}`.toLowerCase().includes(needle));
  }, [query, tasks]);

  return (
    <div className="sheet" role="dialog" aria-label="TickTick tasks">
      <div className="sheet-inner">
        <div className="nav">
          <button className="ghost" type="button" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
          <div className="ti">TickTick</div>
          <button className="ghost ticktick-refresh" type="button" onClick={() => void load()} disabled={loading}>
            Refresh
          </button>
        </div>
        <div className="sheet-scroll ticktick-sheet">
          {!status?.connected ? (
            <div className="ticktick-empty">
              <h2>Connect TickTick</h2>
              <p>Pull in an open task when you want one. Home stays as it is until then.</p>
              <div className="menu-actions">
                {status?.oauthAvailable ? (
                  <a className="pill-btn lime" href="/api/ticktick/oauth">
                    Connect TickTick
                  </a>
                ) : null}
                <button
                  className="pill-btn"
                  type="button"
                  onClick={() => {
                    void api("/api/ticktick/connect", { method: "POST", body: JSON.stringify({ mock: true }) })
                      .then(() => load())
                      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not open sample tasks."));
                  }}
                >
                  Try sample tasks
                </button>
              </div>
              <p className="hint">Menu → TickTick can also save a personal API token.</p>
              {error ? <div className="error">{error}</div> : null}
            </div>
          ) : picked ? (
            <div className="ticktick-pair">
              <div className="ticktick-kicker">{picked.projectName}</div>
              <h2>{picked.title}</h2>
              <p>Time it as one of your Good Blocks, or keep the task title on its own.</p>
              <button
                className="ticktick-choice"
                type="button"
                disabled={busy || !ticktickActivity}
                onClick={() => {
                  if (!ticktickActivity) return;
                  onStart(ticktickActivity.id, targetFromMinutes(defaultMinutesFor(ticktickActivity.slug)) ?? 30, picked);
                }}
              >
                <b>Time this task</b>
                <span>The timer shows the TickTick title.</span>
              </button>
              <div className="ticktick-pair-list">
                {visible
                  .filter((activity) => activity.slug !== "ticktick-task")
                  .map((activity) => (
                    <button
                      key={activity.id}
                      type="button"
                      className="ticktick-choice"
                      disabled={busy}
                      onClick={() =>
                        onStart(activity.id, targetFromMinutes(defaultMinutesFor(activity.slug)) ?? defaultMinutesFor(activity.slug), picked)
                      }
                    >
                      <b>{activity.name}</b>
                      <span>Pair this task with {activity.shortName}.</span>
                    </button>
                  ))}
              </div>
              <button className="manifesto-link" type="button" onClick={() => setPicked(null)}>
                Back to tasks
              </button>
            </div>
          ) : (
            <>
              <label className="ticktick-search">
                <span className="sr-only">Search tasks</span>
                <input
                  value={query}
                  placeholder="Search open tasks"
                  aria-label="Search tasks"
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              {status.source === "mock" ? <p className="hint">Sample tasks, for trying the flow.</p> : null}
              {loading ? <p className="hint">Opening your open tasks…</p> : null}
              {error ? <div className="error">{error}</div> : null}
              {!loading && filtered.length === 0 ? <p className="hint">No open tasks match just now.</p> : null}
              <div className="ticktick-list">
                {filtered.map((task) => (
                  <button key={`${task.projectId}-${task.id}`} type="button" className="ticktick-task" onClick={() => setPicked(task)}>
                    <b>{task.title}</b>
                    <span>
                      {task.projectName}
                      {dueLabel(task.dueDate) ? ` · ${dueLabel(task.dueDate)}` : ""}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
