"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { api, downloadExport } from "@/lib/client";
import type { Activity, AppState, AuthStatus, Block, CategoryId, TargetMinutes } from "@/lib/types";
import { defaultMinutesFor, isWalkActivity, targetFromMinutes } from "@/lib/catalog";
import { dayKey } from "@/lib/time";
import { AddSheet } from "./AddSheet";
import { AuthView } from "./AuthView";
import { EditBlockSheet } from "./EditBlockSheet";
import { HomeView } from "./HomeView";
import { LiveTimer } from "./LiveTimer";
import { ChipIcon, HomeIcon, MegaIcon, ReportsIcon } from "./Icons";
import { LogView } from "./LogView";
import { ChipAwayView } from "./ChipAwayView";
import { ManifestoView } from "./ManifestoView";
import { MegaStonesView } from "./MegaStonesView";
import { MenuView } from "./MenuView";
import { PinSheet } from "./PinSheet";
import { ReportsView } from "./ReportsView";
import { NotePrompt } from "./NotePrompt";
import { TickTickSheet } from "./TickTickSheet";
import { WalkPrompt } from "./WalkPrompt";
import type { TickTickTask } from "@/lib/ticktick";
import { WalkSettingsSheet } from "./WalkSettingsSheet";
import { playStoneTap, unlockStoneFeel } from "@/lib/stone-feel";

type Tab = "home" | "log" | "chip" | "mega" | "reports" | "menu" | "manifesto";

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
  | { kind: "replace"; activityId: string; target: TargetMinutes; intention: string; name: string; task?: TickTickTask }
  | { kind: "remove-activity"; activity: Activity }
  | null;

export function GoodBlocksApp() {
  const [state, setState] = useState<AppState | null>(null);
  const [auth, setAuth] = useState<AuthStatus | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("home");
  const [chipFocus, setChipFocus] = useState<string | null>(null);
  const [sheet, setSheet] = useState<"add" | "pins" | "walk" | "ticktick" | null>(null);
  const [notePrompt, setNotePrompt] = useState<{
    id: string;
    name: string;
    shape: string;
    color: string;
    note: string;
    slug: string | null;
    activityName: string | null;
    ticktickTitle: string | null;
  } | null>(null);
  const [logActivityId, setLogActivityId] = useState<string | null>(null);
  const [walkPrompt, setWalkPrompt] = useState<{ blockId: string } | null>(null);
  const [issuedToken, setIssuedToken] = useState<string | null>(null);
  const [editing, setEditing] = useState<Block | null>(null);
  const now = useSyncExternalStore(subscribeClock, getClockSnapshot, getServerClockSnapshot);
  const [intention, setIntention] = useState("");
  const [intentions, setIntentions] = useState<string[]>([]);
  const intentionDay = useRef("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; kind: "ok" | "err" } | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [timerOpen, setTimerOpen] = useState(false);
  const [timerFinish, setTimerFinish] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const intentionDirty = useRef(false);
  const toastTimer = useRef<number | null>(null);

  const refresh = useCallback(async () => {
    try {
      const next = await api<AppState>("/api/bootstrap");
      setState(next);
      setAuth({
        needsSetup: false,
        authenticated: true,
        user: { name: next.viewer.name, email: next.viewer.email, isOwner: next.viewer.isOwner },
      });
      setLoadError(null);
      if (!intentionDirty.current) setIntention(next.timer?.intention ?? "");
      const day = dayKey(new Date());
      intentionDay.current = day;
      const planned = await api<{ intentions: { activityId: string }[] }>(`/api/intentions?day=${day}`);
      setIntentions(planned.intentions.map((item) => item.activityId));
      return next;
    } catch (error) {
      const status = (error as Error & { status?: number }).status;
      if (status === 401) {
        setState(null);
        const nextAuth = await api<AuthStatus>("/api/auth/status");
        setAuth(nextAuth);
        return null;
      }
      throw error;
    }
  }, []);

  const loadAuth = useCallback(async () => {
    const status = await api<AuthStatus>("/api/auth/status");
    setAuth(status);
    if (!status.authenticated) {
      setState(null);
      setLoadError(null);
      return status;
    }
    await refresh();
    return status;
  }, [refresh]);

  useEffect(() => {
    let cancelled = false;
    api<AuthStatus>("/api/auth/status")
      .then(async (status) => {
        if (cancelled) return;
        setAuth(status);
        if (!status.authenticated) {
          setState(null);
          setLoadError(null);
          return;
        }
        const next = await api<AppState>("/api/bootstrap");
        if (cancelled) return;
        setState(next);
        setLoadError(null);
        if (!intentionDirty.current) setIntention(next.timer?.intention ?? "");
        const day = dayKey(new Date());
        const planned = await api<{ intentions: { activityId: string }[] }>(`/api/intentions?day=${day}`);
        if (!cancelled) setIntentions(planned.intentions.map((item) => item.activityId));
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
    const unlock = () => unlockStoneFeel();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible" && state) refresh().catch(() => undefined);
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [refresh, state]);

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

  function maybePromptWalk(
    saved: { id?: string | null; slug?: string | null; activityName?: string | null },
    autoTrack: boolean,
  ) {
    if (!saved.id || autoTrack) return;
    if (!isWalkActivity({ slug: saved.slug, name: saved.activityName ?? "", activityName: saved.activityName ?? "" })) return;
    setWalkPrompt({ blockId: saved.id });
  }

  async function finishTimer(times?: { startedAt: string; endedAt: string }) {
    const current = state?.timer;
    if (!current) return;
    const savedNote = intention.trim();
    await run(async () => {
      const saved = await api<{ id: string | null; slug: string | null; activityName: string | null }>("/api/timer", {
        method: "POST",
        body: JSON.stringify({
          action: "stop",
          startedAt: times?.startedAt ?? current.startedAt,
          endedAt: times?.endedAt ?? new Date().toISOString(),
          intention: savedNote,
        }),
      });
      if (!saved.id) return;
      setNotePrompt({
        id: saved.id,
        name: current.activityName,
        shape: current.shape,
        color: current.color,
        note: savedNote,
        slug: saved.slug,
        activityName: saved.activityName,
        ticktickTitle: current.ticktickTitle,
      });
      const next = intentions.filter((id) => id !== current.activityId);
      setIntentions(next);
      void api("/api/intentions", {
        method: "PUT",
        body: JSON.stringify({ day: dayKey(new Date()), activityIds: next }),
      }).catch(() => undefined);
    }, "Block saved");
  }

  async function startActivity(activityId: string, target: TargetMinutes, note: string, name: string, task?: TickTickTask) {
    try {
      setBusy(true);
      setActionError(null);
      await api("/api/timer", {
        method: "POST",
        body: JSON.stringify({
          action: "start",
          activityId,
          targetMinutes: target,
          intention: note,
          ticktickTaskId: task?.id,
          ticktickProjectId: task?.projectId,
          ticktickTitle: task?.title,
        }),
      });
      intentionDirty.current = false;
      setSheet(null);
      setTab("home");
      setTimerOpen(true);
      setTimerFinish(false);
      playStoneTap();
      await refresh();
    } catch (error) {
      const err = error as Error & { code?: string };
      if (err.code === "timer_active") {
        setDialog({ kind: "replace", activityId, target, intention: note, name, task });
      } else {
        const message = err.message || "Could not start the timer.";
        setActionError(message);
        showToast(message);
      }
    } finally {
      setBusy(false);
    }
  }

  if (auth && !auth.authenticated) {
    return <AuthView needsSetup={auth.needsSetup} onSignedIn={() => loadAuth().then(() => undefined)} />;
  }

  if (!state || now === 0) {
    return (
      <>
        <div className="page-dots" />
        <div className="phone">
          <div className="loading">{loadError ?? "Opening your blocks…"}</div>
          {loadError ? (
            <div style={{ textAlign: "center" }}>
              <button className="pill-btn lime" type="button" onClick={() => loadAuth().catch(() => undefined)}>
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
      <div className={`phone${timer ? " timing" : ""}`}>
        {tab === "home" ? (
          <HomeView
            state={state}
            now={now}
            onOpenMore={() => setMoreOpen(true)}
            onOpenLibrary={() => {
              setActionError(null);
              setLogActivityId(null);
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
            onStartSuggested={(activity, minutes) =>
              startActivity(
                activity.id,
                targetFromMinutes(minutes) ?? minutes,
                "",
                activity.shortName,
              )
            }
            onLogPast={(activity, minutes) => {
              const endedAt = new Date();
              const startedAt = new Date(endedAt.getTime() - minutes * 60_000);
              void run(async () => {
                const saved = await api<{ id: string; slug: string | null; activityName: string | null }>("/api/blocks", {
                  method: "POST",
                  body: JSON.stringify({
                    activityId: activity.id,
                    startedAt: startedAt.toISOString(),
                    endedAt: endedAt.toISOString(),
                    intention: "",
                  }),
                });
                maybePromptWalk(saved, state.settings.autoTrackWalkSteps);
              }, "Block logged");
            }}
            intentions={intentions}
            onActivateIntention={(activity) =>
              startActivity(
                activity.id,
                targetFromMinutes(defaultMinutesFor(activity.slug)) ?? defaultMinutesFor(activity.slug),
                "",
                activity.shortName,
              )
            }
            onRemoveIntention={(activityId) => {
              const next = intentions.filter((id) => id !== activityId);
              setIntentions(next);
              void api("/api/intentions", {
                method: "PUT",
                body: JSON.stringify({ day: dayKey(new Date()), activityIds: next }),
              }).catch(() => undefined);
            }}
            onReorderIntentions={(activityIds) => {
              setIntentions(activityIds);
              void api("/api/intentions", {
                method: "PUT",
                body: JSON.stringify({ day: dayKey(new Date()), activityIds }),
              }).catch(() => undefined);
            }}
            onDropIntention={(activityId) => {
              if (intentions.includes(activityId)) return;
              const next = [...intentions, activityId];
              setIntentions(next);
              void api("/api/intentions", {
                method: "PUT",
                body: JSON.stringify({ day: dayKey(new Date()), activityIds: next }),
              }).catch(() => undefined);
            }}
            onQuickSave={(input) =>
              run(async () => {
                const saved = await api<{ id: string; slug: string | null; activityName: string | null }>("/api/blocks", {
                  method: "POST",
                  body: JSON.stringify(input),
                });
                if (input.activityId) {
                  const next = intentions.filter((id) => id !== input.activityId);
                  setIntentions(next);
                  await api("/api/intentions", {
                    method: "PUT",
                    body: JSON.stringify({ day: dayKey(new Date()), activityIds: next }),
                  });
                }
                setTab("home");
                maybePromptWalk(saved, state.settings.autoTrackWalkSteps);
              }, "Block logged")
            }
            onRememberPhrase={async (phrase, activityId) => {
              const saved = await api<{ aliases: { phrase: string; activityId: string }[] }>("/api/aliases", {
                method: "PUT",
                body: JSON.stringify({ phrase, activityId }),
              });
              setState((current) => (current ? { ...current, aliases: saved.aliases } : current));
            }}
            onAddAndLog={(input) =>
              run(async () => {
                const created = await api<{ id: string | null }>("/api/activities", {
                  method: "POST",
                  body: JSON.stringify({ name: input.name, category: input.category ?? "body", stoneId: input.stoneId }),
                });
                if (!created.id) throw new Error("Could not add that Good Block.");
                await api("/api/blocks", {
                  method: "POST",
                  body: JSON.stringify({
                    activityId: created.id,
                    startedAt: input.startedAt,
                    endedAt: input.endedAt,
                    intention: input.intention,
                  }),
                });
                setTab("home");
              }, "Good Block added")
            }
            onFocusTimer={() => setTimerOpen(true)}
            onEditBlock={setEditing}
          />
        ) : null}
        {tab === "log" ? <LogView blocks={state.blocks} activities={state.activities} onEdit={setEditing} onBack={() => setTab("home")} /> : null}
        {tab === "chip" ? (
          <ChipAwayView
            timer={state.timer}
            now={now}
            note={intention}
            busy={busy}
            focusId={chipFocus}
            onNote={(value) => {
              intentionDirty.current = true;
              setIntention(value);
            }}
            onStartMega={async (megaId, title) => {
              setBusy(true);
              try {
                await api("/api/mega", { method: "POST", body: JSON.stringify({ action: "chip", id: megaId }) });
                intentionDirty.current = false;
                setTimerOpen(true);
                setTimerFinish(false);
                playStoneTap();
                await refresh();
              } catch (error) {
                const err = error as Error & { code?: string };
                showToast(err.code === "timer_active" ? "A block is already timing." : err.message || `Could not start ${title}.`);
                throw error;
              } finally {
                setBusy(false);
              }
            }}
            onStartQuick={async (note) => {
              setBusy(true);
              try {
                await api("/api/mega", { method: "POST", body: JSON.stringify({ action: "chip-quick", note }) });
                intentionDirty.current = false;
                setTimerOpen(true);
                setTimerFinish(false);
                playStoneTap();
                await refresh();
              } catch (error) {
                const err = error as Error & { code?: string };
                showToast(err.code === "timer_active" ? "A block is already timing." : err.message || "Could not start carving.");
                throw error;
              } finally {
                setBusy(false);
              }
            }}
            onPause={() => void run(async () => { await api("/api/timer", { method: "POST", body: JSON.stringify({ action: "pause" }) }); })}
            onResume={() => void run(async () => { await api("/api/timer", { method: "POST", body: JSON.stringify({ action: "resume" }) }); })}
            onStop={() => {
              setTimerOpen(true);
              setTimerFinish(true);
            }}
          />
        ) : null}
        {tab === "mega" ? (
          <MegaStonesView
            busy={busy}
            onLogged={async () => {
              await refresh();
            }}
            onChip={(megaId) => {
              setChipFocus(megaId);
              setTab("chip");
            }}
          />
        ) : null}
        {tab === "reports" ? (
          <ReportsView
            blocks={state.blocks}
            activities={state.activities}
            now={now}
            weekStartKey={state.weekStart}
            weekReflection={state.weekReflection}
            onEdit={setEditing}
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
            onBack={() => setTab("home")}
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
            onOpenWalkSettings={() => setSheet("walk")}
            onOpenTickTick={() => setSheet("ticktick")}
            onSignOut={() => {
              void (async () => {
                setBusy(true);
                try {
                  await api("/api/auth/logout", { method: "POST", body: JSON.stringify({}) });
                  setState(null);
                  setWalkPrompt(null);
                  setIssuedToken(null);
                  setTab("home");
                  await loadAuth();
                } catch (error) {
                  showToast(error instanceof Error ? error.message : "Could not sign out.");
                } finally {
                  setBusy(false);
                }
              })();
            }}
          />
        ) : null}
        {tab === "manifesto" ? <ManifestoView onBack={() => setTab("menu")} /> : null}

        {timer ? (
          <LiveTimer
            timer={timer}
            now={now}
            intention={intention}
            busy={busy}
            open={timerOpen}
            finishOpen={timerFinish}
            onOpen={() => setTimerOpen(true)}
            onClose={() => setTimerOpen(false)}
            onFinishOpen={() => setTimerFinish(true)}
            onFinishClose={() => setTimerFinish(false)}
            onIntention={(value) => {
              intentionDirty.current = true;
              setIntention(value);
            }}
            onPause={() => run(() => api("/api/timer", { method: "POST", body: JSON.stringify({ action: "pause" }) }).then(() => undefined))}
            onResume={() => run(() => api("/api/timer", { method: "POST", body: JSON.stringify({ action: "resume" }) }).then(() => undefined))}
            onFinish={(times) => void finishTimer(times)}
            onDiscard={() => setDialog({ kind: "discard" })}
            onStartedAt={(startedAt) =>
              run(() =>
                api("/api/timer", {
                  method: "POST",
                  body: JSON.stringify({ action: "startedAt", startedAt: startedAt.toISOString() }),
                }).then(() => undefined),
              )
            }
          />
        ) : null}

        {moreOpen ? (
          <div className="wheel-back" role="dialog" aria-label="Library and settings" onClick={() => setMoreOpen(false)}>
            <div className="wheel-sheet more-sheet" onClick={(event) => event.stopPropagation()}>
              <div className="wheel-head">
                <button type="button" className="wheel-cancel" onClick={() => setMoreOpen(false)}>
                  Close
                </button>
                <div className="wheel-title">More</div>
                <span className="wheel-done" />
              </div>
              <div className="more-list">
                <button type="button" onClick={() => { setMoreOpen(false); setSheet("pins"); }}>Today stones</button>
                <button type="button" onClick={() => { setMoreOpen(false); setActionError(null); setLogActivityId(null); setSheet("add"); }}>Library</button>
                <button type="button" onClick={() => { setMoreOpen(false); setTab("log"); }}>Log</button>
                <button type="button" onClick={() => { setMoreOpen(false); setSheet("ticktick"); }}>TickTick</button>
                <button type="button" onClick={() => { setMoreOpen(false); setTab("menu"); }}>Settings</button>
              </div>
            </div>
          </div>
        ) : null}

        <nav
          className="tabbar"
          aria-label="Main"
          style={{
            ["--tab-index" as string]: Math.max(
              0,
              ["home", "reports", "chip", "mega"].indexOf(tab === "home" || tab === "reports" || tab === "chip" || tab === "mega" ? tab : "home"),
            ),
          }}
        >
          <i
            className="tab-thumb"
            style={{
              transform: `translateX(${Math.max(0, ["home", "reports", "chip", "mega"].indexOf(tab === "home" || tab === "reports" || tab === "chip" || tab === "mega" ? tab : "home")) * 100}%)`,
            }}
          />
          {(
            [
              ["home", "Today", HomeIcon],
              ["reports", "Reports", ReportsIcon],
              ["chip", "Chip Away", ChipIcon],
              ["mega", "Mega", MegaIcon],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              className={tab === id ? "on" : ""}
              onClick={() => setTab(id)}
            >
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
          initialActivityId={logActivityId}
          initialMode={logActivityId ? "manual" : "timer"}
          onClose={() => {
            setSheet(null);
            setLogActivityId(null);
          }}
          onStart={(activityId, target, note) => {
            const activity = state.activities.find((item) => item.id === activityId);
            startActivity(activityId, target, note, activity?.shortName ?? "this block");
          }}
          onSaveManual={(input) =>
            run(async () => {
              const saved = await api<{ id: string; slug: string | null; activityName: string | null }>("/api/blocks", {
                method: "POST",
                body: JSON.stringify(input),
              });
              setSheet(null);
              setTab("log");
              maybePromptWalk(saved, state.settings.autoTrackWalkSteps);
            }, "Block logged")
          }
        />
      ) : null}

      {sheet === "ticktick" ? (
        <TickTickSheet
          activities={state.activities}
          busy={busy}
          onClose={() => setSheet(null)}
          onStart={(activityId, target, task) => {
            const activity = state.activities.find((item) => item.id === activityId);
            void startActivity(activityId, target, "", task.title || activity?.shortName || "this task", task);
          }}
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

      {notePrompt ? (
        <NotePrompt
          name={notePrompt.name}
          shape={notePrompt.shape}
          color={notePrompt.color}
          initialNote={notePrompt.note}
          ticktickTitle={notePrompt.ticktickTitle}
          busy={busy}
          error={actionError}
          onSkip={(checkOff) => {
            const saved = notePrompt;
            void run(async () => {
              if (checkOff && saved.ticktickTitle) {
                await api("/api/ticktick/complete", { method: "POST", body: JSON.stringify({ blockId: saved.id }) });
              }
              setNotePrompt(null);
              maybePromptWalk({ id: saved.id, slug: saved.slug, activityName: saved.activityName }, state?.settings.autoTrackWalkSteps ?? false);
            }, checkOff && saved.ticktickTitle ? "Checked off in TickTick" : undefined);
          }}
          onAdjustTimes={() => {
            const block = state?.blocks.find((item) => item.id === notePrompt.id) ?? null;
            if (block) {
              setNotePrompt(null);
              setEditing(block);
            }
          }}
          onSave={(note, checkOff) =>
            run(async () => {
              await api(`/api/entries/${notePrompt.id}`, {
                method: "PATCH",
                body: JSON.stringify({ intention: note }),
              });
              if (checkOff && notePrompt.ticktickTitle) {
                await api("/api/ticktick/complete", { method: "POST", body: JSON.stringify({ blockId: notePrompt.id }) });
              }
              const saved = notePrompt;
              setNotePrompt(null);
              maybePromptWalk({ id: saved.id, slug: saved.slug, activityName: saved.activityName }, state?.settings.autoTrackWalkSteps ?? false);
            }, checkOff && notePrompt.ticktickTitle ? "Checked off in TickTick" : note ? "Note saved" : "Block saved")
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
                      void finishTimer();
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
                            ticktickTaskId: next.task?.id,
                            ticktickProjectId: next.task?.projectId,
                            ticktickTitle: next.task?.title,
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

      {sheet === "walk" ? (
        <WalkSettingsSheet
          autoTrack={state.settings.autoTrackWalkSteps}
          hasApiToken={state.settings.hasApiToken}
          issuedToken={issuedToken}
          busy={busy}
          onClose={() => setSheet(null)}
          onToggle={(enabled) =>
            run(() =>
              api("/api/settings", {
                method: "PATCH",
                body: JSON.stringify({ autoTrackWalkSteps: enabled }),
              }).then(() => undefined),
            )
          }
          onIssueToken={() =>
            run(async () => {
              const result = await api<{ apiToken?: string }>("/api/settings", {
                method: "PATCH",
                body: JSON.stringify({ issueApiToken: true, autoTrackWalkSteps: true }),
              });
              if (result.apiToken) setIssuedToken(result.apiToken);
            })
          }
        />
      ) : null}

      {walkPrompt ? (
        <WalkPrompt
          busy={busy}
          onEnableSync={() => {
            setWalkPrompt(null);
            setSheet("walk");
            run(async () => {
              const result = await api<{ apiToken?: string }>("/api/settings", {
                method: "PATCH",
                body: JSON.stringify({ issueApiToken: true, autoTrackWalkSteps: true }),
              });
              if (result.apiToken) setIssuedToken(result.apiToken);
            });
          }}
          onSaveSteps={(steps) =>
            run(async () => {
              await api(`/api/entries/${walkPrompt.blockId}/steps`, {
                method: "PATCH",
                body: JSON.stringify({ steps }),
              });
              setWalkPrompt(null);
            }, "Steps saved")
          }
          onDismiss={() => setWalkPrompt(null)}
        />
      ) : null}

      {toast && !walkPrompt && !notePrompt ? <div className={`toast ${toast.kind}`}>{toast.message}</div> : null}
    </>
  );
}
