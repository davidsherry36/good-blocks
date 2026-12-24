"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { api, downloadExport } from "@/lib/client";
import { timerElapsedMs } from "@/lib/time";
import type { Activity, AppState, Block, CategoryId, TargetMinutes } from "@/lib/types";
import { defaultMinutesFor, targetFromMinutes } from "@/lib/catalog";
import { AddSheet } from "./AddSheet";
import { EditBlockSheet } from "./EditBlockSheet";
import { HomeView } from "./HomeView";
import { HomeIcon, LogIcon, MenuIcon, ReportsIcon } from "./Icons";
import { LogView } from "./LogView";
import { ManifestoView } from "./ManifestoView";
import { MenuView } from "./MenuView";
import { PinSheet } from "./PinSheet";
import { ReportsView } from "./ReportsView";
import { SaveTimerSheet } from "./SaveTimerSheet";

type Tab = "home" | "log" | "reports" | "menu" | "manifesto";

let clockMs = 0;
let clockTimer: number | null = null;
const clockListeners = new Set<() => void>();

function emitClock() {
  clockMs = Date.now();
  clockListeners.forEach((listener) => listener());
}

function subscribeClock(onStoreChange: () => void) {
  clockListeners.add(onStoreChange);
  if (clockTimer == null) {
    clockMs = Date.now();
    clockTimer = window.setInterval(emitClock, 250);
    document.addEventListener("visibilitychange", emitClock);
  }
  queueMicrotask(onStoreChange);
  return () => {
    clockListeners.delete(onStoreChange);
    if (clockListeners.size === 0 && clockTimer != null) {
      window.clearInterval(clockTimer);
      clockTimer = null;
      document.removeEventListener("visibilitychange", emitClock);
    }
  };
}

function getClockSnapshot() {
  return clockMs;
}

function getServerClockSnapshot() {
  return 0;
}

type Dialog =
  | { kind: "discard" }
  | { kind: "short" }
  | { kind: "delete"; block: Block }
  | { kind: "replace"; activityId: string; target: TargetMinutes; intention: string; name: string }
  | { kind: "remove-activity"; activity: Activity }
  | null;

export function GoodBlocksApp() {
  const [state, setState] = useState<AppState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("home");
  const [sheet, setSheet] = useState<"add" | "pins" | "save" | null>(null);
  const [editing, setEditing] = useState<Block | null>(null);
  const now = useSyncExternalStore(subscribeClock, getClockSnapshot, getServerClockSnapshot);
  const [intention, setIntention] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; kind: "ok" | "err" } | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const intentionDirty = useRef(false);
  const toastTimer = useRef<number | null>(null);

  const refresh = useCallback(async () => {
    const next = await api<AppState>("/api/bootstrap");
    setState(next);
    setLoadError(null);
    if (!intentionDirty.current) setIntention(next.timer?.intention ?? "");
    return next;
  }, []);

  useEffect(() => {
    let cancelled = false;
    api<AppState>("/api/bootstrap")
      .then((next) => {
        if (cancelled) return;
        setState(next);
        setLoadError(null);
        if (!intentionDirty.current) setIntention(next.timer?.intention ?? "");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setLoadError(error instanceof Error ? error.message : "Could not load your blocks.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh().catch(() => undefined);
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [refresh]);

  useEffect(() => {
    if (!intentionDirty.current || !state?.timer) return;
    const handle = window.setTimeout(() => {
      api("/api/timer", { method: "POST", body: JSON.stringify({ action: "intention", intention }) })
        .then(() => {
          intentionDirty.current = false;
        })
        .catch(() => undefined);
    }, 400);
    return () => window.clearTimeout(handle);
  }, [intention, state?.timer]);

  function showToast(message: string, kind: "ok" | "err" = "err") {
    setToast({ message, kind });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2000);
  }

  async function run(work: () => Promise<void>, okMessage?: string) {
    setBusy(true);
    setActionError(null);
    try {
      await work();
      await refresh();
      if (okMessage) showToast(okMessage, "ok");
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Something went wrong.";
      setActionError(message);
      showToast(message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function startActivity(activityId: string, target: TargetMinutes, note: string, name: string) {
    try {
      setBusy(true);
      setActionError(null);
      await api("/api/timer", {
        method: "POST",
        body: JSON.stringify({ action: "start", activityId, targetMinutes: target, intention: note }),
      });
      intentionDirty.current = false;
      setSheet(null);
      setTab("home");
      await refresh();
    } catch (error) {
      const err = error as Error & { code?: string };
      if (err.code === "timer_active") {
        setDialog({ kind: "replace", activityId, target, intention: note, name });
      } else {
        const message = err.message || "Could not start the timer.";
        setActionError(message);
        showToast(message);
      }
    } finally {
      setBusy(false);
    }
  }

  if (!state || now === 0) {
    return (
      <>
        <div className="page-dots" />
        <div className="phone">
          <div className="loading">{loadError ?? "Opening your blocks…"}</div>
          {loadError ? (
            <div style={{ textAlign: "center" }}>
              <button className="pill-btn lime" type="button" onClick={() => refresh().catch(() => undefined)}>
                Try again
              </button>
            </div>
          ) : null}
        </div>
      </>
    );
  }

  const timer = state.timer;

  return (
    <>
      <div className="page-dots" />
      <div className="phone">
        {tab === "home" ? (
          <HomeView
            state={state}
            now={now}
            intention={intention}
            onIntention={(value) => {
              intentionDirty.current = true;
              setIntention(value);
            }}
            onOpenMenu={() => setTab("menu")}
            onEditPins={() => setSheet("pins")}
            onOpenAdd={() => {
              setActionError(null);
              setSheet("add");
            }}
            busy={busy}
            onStart={(activity) =>
              startActivity(
                activity.id,
                targetFromMinutes(defaultMinutesFor(activity.slug)) ?? defaultMinutesFor(activity.slug),
                "",
                activity.shortName,
              )
            }
            onPause={() => run(() => api("/api/timer", { method: "POST", body: JSON.stringify({ action: "pause" }) }).then(() => undefined))}
            onResume={() => run(() => api("/api/timer", { method: "POST", body: JSON.stringify({ action: "resume" }) }).then(() => undefined))}
            onStop={() => {
              if (timer && timerElapsedMs(timer, Date.now()) < 20_000) setDialog({ kind: "short" });
              else setSheet("save");
            }}
            onDiscard={() => setDialog({ kind: "discard" })}
            onStartedAt={(startedAt) =>
              run(() =>
                api("/api/timer", {
                  method: "POST",
                  body: JSON.stringify({ action: "startedAt", startedAt: startedAt.toISOString() }),
                }).then(() => undefined),
              )
            }
            onQuickSave={(input) =>
              run(async () => {
                await api("/api/blocks", { method: "POST", body: JSON.stringify(input) });
                setTab("log");
              }, "Block logged")
            }
            onFocusTimer={() => document.getElementById("live-timer")?.scrollIntoView({ behavior: "smooth", block: "start" })}
          />
        ) : null}
        {tab === "log" ? <LogView blocks={state.blocks} onEdit={setEditing} /> : null}
        {tab === "reports" ? (
          <ReportsView
            blocks={state.blocks}
            activities={state.activities}
            now={now}
            weekStartKey={state.weekStart}
            weekReflection={state.weekReflection}
            onEdit={setEditing}
            onExport={() => setTab("menu")}
            onSaveReflection={(note) =>
              run(
                () =>
                  api("/api/reflection", {
                    method: "PUT",
                    body: JSON.stringify({ weekStart: state.weekStart, note }),
                  }).then(() => undefined),
                "Reflection saved",
              )
            }
          />
        ) : null}
        {tab === "menu" ? (
          <MenuView
            activities={state.activities}
            hasDemo={state.hasDemo}
            busy={busy}
            error={actionError}
            onEditPins={() => setSheet("pins")}
            onAdd={(name, category: CategoryId) =>
              run(() => api("/api/activities", { method: "POST", body: JSON.stringify({ name, category }) }).then(() => undefined))
            }
            onLook={(activity, shape, color) =>
              run(() =>
                api("/api/activities", {
                  method: "PATCH",
                  body: JSON.stringify({ id: activity.id, shape, color }),
                }).then(() => undefined),
              )
            }
            onRemove={(activity) => setDialog({ kind: "remove-activity", activity })}
            onExport={(format) => {
              downloadExport(format).catch((error: unknown) => {
                showToast(error instanceof Error ? error.message : "Could not export your blocks.");
              });
            }}
            onLoadDemo={() =>
              run(() =>
                api("/api/demo", {
                  method: "POST",
                  body: JSON.stringify({ action: "load", timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
                }).then(() => undefined),
              )
            }
            onClearDemo={() =>
              run(() => api("/api/demo", { method: "POST", body: JSON.stringify({ action: "clear" }) }).then(() => undefined))
            }
            onOpenManifesto={() => setTab("manifesto")}
          />
        ) : null}
        {tab === "manifesto" ? <ManifestoView onBack={() => setTab("menu")} /> : null}

        <nav
          className="tabbar"
          aria-label="Main"
          style={{ ["--tab-index" as string]: ["home", "log", "reports", "menu"].indexOf(tab === "manifesto" ? "menu" : tab) }}
        >
          <i className="tab-thumb" />
          {(
            [
              ["home", "Home", HomeIcon],
              ["log", "Log", LogIcon],
              ["reports", "Reports", ReportsIcon],
              ["menu", "Menu", MenuIcon],
            ] as const
          ).map(([id, label, Icon]) => (
            <button key={id} type="button" className={tab === id || (id === "menu" && tab === "manifesto") ? "on" : ""} onClick={() => setTab(id)}>
              <Icon />
              <span>{label}</span>
              {id === "home" && timer ? <i className="badge" /> : null}
            </button>
          ))}
        </nav>
      </div>

      {sheet === "add" ? (
        <AddSheet
          activities={state.activities}
          busy={busy}
          error={actionError}
          onClose={() => setSheet(null)}
          onStart={(activityId, target, note) => {
            const activity = state.activities.find((item) => item.id === activityId);
            startActivity(activityId, target, note, activity?.shortName ?? "this block");
          }}
          onSaveManual={(input) =>
            run(async () => {
              await api("/api/blocks", { method: "POST", body: JSON.stringify(input) });
              setSheet(null);
              setTab("log");
            }, "Block logged")
          }
        />
      ) : null}

      {sheet === "pins" ? (
        <PinSheet
          activities={state.activities}
          pins={state.pins}
          busy={busy}
          onClose={() => setSheet(null)}
          onSave={(ids) =>
            run(async () => {
              await api("/api/pins", { method: "PUT", body: JSON.stringify({ activityIds: ids }) });
            })
          }
        />
      ) : null}

      {sheet === "save" && timer ? (
        <SaveTimerSheet
          timer={timer}
          intention={intention}
          busy={busy}
          error={actionError}
          onClose={() => setSheet(null)}
          onSave={(input) =>
            run(async () => {
              await api("/api/timer", {
                method: "POST",
                body: JSON.stringify({ action: "stop", ...input }),
              });
              setSheet(null);
              setTab("log");
            }, "Block saved")
          }
        />
      ) : null}

      {editing ? (
        <EditBlockSheet
          block={editing}
          activities={state.activities}
          busy={busy}
          error={actionError}
          onClose={() => setEditing(null)}
          onSave={(input) =>
            run(async () => {
              await api(`/api/blocks/${editing.id}`, { method: "PATCH", body: JSON.stringify(input) });
              setEditing(null);
            }, "Block updated")
          }
          onLook={(activityId, shape, color) =>
            run(() =>
              api("/api/activities", {
                method: "PATCH",
                body: JSON.stringify({ id: activityId, shape, color }),
              }).then(() => undefined),
            )
          }
          onDelete={() => setDialog({ kind: "delete", block: editing })}
        />
      ) : null}

      {dialog ? (
        <div className="dialog-back">
          <div className="dialog" role="dialog">
            {dialog.kind === "discard" ? (
              <>
                <h3>Discard this block?</h3>
                <p>The timer will stop and nothing will be saved.</p>
                <div className="row">
                  <button type="button" onClick={() => setDialog(null)}>
                    Keep timing
                  </button>
                  <button
                    className="primary"
                    type="button"
                    onClick={() => {
                      setDialog(null);
                      run(() => api("/api/timer", { method: "POST", body: JSON.stringify({ action: "discard" }) }).then(() => undefined));
                    }}
                  >
                    Discard
                  </button>
                </div>
              </>
            ) : null}
            {dialog.kind === "short" ? (
              <>
                <h3>Save this short block?</h3>
                <p>It has only been a few seconds.</p>
                <div className="row">
                  <button
                    type="button"
                    onClick={() => {
                      setDialog(null);
                      run(() => api("/api/timer", { method: "POST", body: JSON.stringify({ action: "discard" }) }).then(() => undefined));
                    }}
                  >
                    Discard
                  </button>
                  <button
                    className="primary"
                    type="button"
                    onClick={() => {
                      setDialog(null);
                      setSheet("save");
                    }}
                  >
                    Save
                  </button>
                </div>
              </>
            ) : null}
            {dialog.kind === "delete" ? (
              <>
                <h3>Remove this block?</h3>
                <p>It will leave your log. You can always time it again later.</p>
                <div className="row">
                  <button type="button" onClick={() => setDialog(null)}>
                    Keep
                  </button>
                  <button
                    className="primary"
                    type="button"
                    onClick={() => {
                      const id = dialog.block.id;
                      setDialog(null);
                      run(async () => {
                        await api(`/api/blocks/${id}`, { method: "DELETE" });
                        setEditing(null);
                      });
                    }}
                  >
                    Remove
                  </button>
                </div>
              </>
            ) : null}
            {dialog.kind === "replace" ? (
              <>
                <h3>A block is already timing</h3>
                <p>Save the current block, then start {dialog.name}?</p>
                <div className="row">
                  <button type="button" onClick={() => setDialog(null)}>
                    Not now
                  </button>
                  <button
                    className="primary"
                    type="button"
                    onClick={() => {
                      const next = dialog;
                      setDialog(null);
                      run(async () => {
                        await api("/api/timer", { method: "POST", body: JSON.stringify({ action: "stop" }) });
                        await api("/api/timer", {
                          method: "POST",
                          body: JSON.stringify({
                            action: "start",
                            activityId: next.activityId,
                            targetMinutes: next.target,
                            intention: next.intention,
                          }),
                        });
                        setSheet(null);
                        setTab("home");
                      });
                    }}
                  >
                    Save & start
                  </button>
                </div>
              </>
            ) : null}
            {dialog.kind === "remove-activity" ? (
              <>
                <h3>Remove {dialog.activity.name}?</h3>
                <p>Past blocks stay in your log. It just leaves the activity list.</p>
                <div className="row">
                  <button type="button" onClick={() => setDialog(null)}>
                    Keep
                  </button>
                  <button
                    className="primary"
                    type="button"
                    onClick={() => {
                      const id = dialog.activity.id;
                      setDialog(null);
                      run(() => api(`/api/activities?id=${id}`, { method: "DELETE" }).then(() => undefined));
                    }}
                  >
                    Remove
                  </button>
                </div>
              </>
            ) : null}
          </div>
        </div>
      ) : null}

      {toast ? <div className={`toast ${toast.kind}`}>{toast.message}</div> : null}
    </>
  );
}
