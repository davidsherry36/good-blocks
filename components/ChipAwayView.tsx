"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import type { MegaBoard, MegaStone } from "@/lib/mega";
import { formatClockHms, timerElapsedMs } from "@/lib/time";
import type { Timer } from "@/lib/types";
import { StoneMark } from "./StoneMark";

type Stage = "quarry" | "rough" | "shaped" | "polished";

const STAGE_LABEL: Record<Stage, string> = {
  quarry: "Raw quarry slab",
  rough: "Rough-hewn",
  shaped: "Shaped",
  polished: "Polished monument",
};

function stageFor(minutes: number, sealed: boolean): Stage {
  if (sealed || minutes >= 180) return "polished";
  if (minutes >= 60) return "shaped";
  if (minutes >= 15) return "rough";
  return "quarry";
}

export function ChipAwayView({
  timer,
  now,
  note,
  busy,
  focusId,
  onNote,
  onStartMega,
  onStartQuick,
  onPause,
  onResume,
  onStop,
}: {
  timer: Timer | null;
  now: number;
  note: string;
  busy: boolean;
  focusId: string | null;
  onNote: (value: string) => void;
  onStartMega: (megaId: string, title: string) => Promise<void>;
  onStartQuick: (note: string) => Promise<void>;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
}) {
  const [board, setBoard] = useState<MegaBoard | null>(null);
  const [picked, setPicked] = useState<string | "quick" | null>(focusId);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<MegaBoard>("/api/mega")
      .then((next) => {
        if (cancelled) return;
        setBoard(next);
        if (focusId && next.active.some((stone) => stone.id === focusId)) setPicked(focusId);
        else if (timer?.megaStoneId && next.active.some((stone) => stone.id === timer.megaStoneId)) setPicked(timer.megaStoneId);
        else if (next.active[0]) setPicked(next.active[0].id);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load carving.");
      });
    return () => {
      cancelled = true;
    };
  }, [focusId, timer?.megaStoneId]);

  const stone: MegaStone | null = useMemo(() => {
    if (!board) return null;
    const id = timer?.megaStoneId ?? (picked && picked !== "quick" ? picked : null);
    if (!id) return null;
    return board.active.find((item) => item.id === id) ?? board.sealed.find((item) => item.id === id) ?? null;
  }, [board, picked, timer?.megaStoneId]);

  const liveMinutes = timer && now ? Math.floor(timerElapsedMs(timer, now) / 60000) : 0;
  const carvedMinutes = (stone?.minutes ?? 0) + (timer?.megaStoneId && timer.megaStoneId === stone?.id ? liveMinutes : 0);
  const stage = stageFor(timer && !stone ? liveMinutes : carvedMinutes, stone?.status === "sealed");
  const clock = formatClockHms(timer && now ? timerElapsedMs(timer, now) : 0);
  const paused = Boolean(timer?.pausedAt);
  const carvingThis = Boolean(timer && ((stone && timer.megaStoneId === stone.id) || (!stone && !timer.megaStoneId)));

  return (
    <div className="screen chip-screen">
      <div className="page-hdr">
        <div>
          <div className="mega-kicker">On the bench</div>
          <h1>Chip Away</h1>
        </div>
      </div>
      <p className="mega-lead">Pick a stone and carve. The face changes as the minutes add up.</p>

      <div className={`chip-bench stage-${stage}${carvingThis && !paused ? " carving" : ""}`}>
        <div className="chip-stone" aria-hidden="true">
          <StoneMark stone={stone?.stoneId ?? "make"} width={168} building={carvingThis && !paused} />
        </div>
        <b>{stone?.title ?? "Quick carve"}</b>
        <span>{STAGE_LABEL[stage]}</span>
        <small>{stone ? `${carvedMinutes} min carved` : `${liveMinutes} min this session`}</small>
      </div>

      {timer ? (
        <div className="chip-live">
          <div className="chip-clock">{clock.hours}:{clock.minutes}:{clock.seconds}</div>
          <p>{carvingThis ? (paused ? "Paused on the bench" : "Carving now") : "Another block is timing. Finish it before a new carve."}</p>
          <label className="field">
            <span>Session note</span>
            <input value={note} maxLength={140} placeholder="What this pass is for" onChange={(event) => onNote(event.target.value.slice(0, 140))} />
          </label>
          <div className="mega-actions">
            {paused ? (
              <button className="pill-btn lime" type="button" disabled={busy} onClick={onResume}>Resume</button>
            ) : (
              <button className="pill-btn" type="button" disabled={busy} onClick={onPause}>Pause</button>
            )}
            <button className="pill-btn lime" type="button" disabled={busy} onClick={onStop}>Finish &amp; save</button>
          </div>
        </div>
      ) : (
        <>
          <div className="chip-picks" role="listbox" aria-label="Stone to carve">
            {(board?.active ?? []).map((item) => (
              <button
                key={item.id}
                type="button"
                className={picked === item.id ? "on" : ""}
                onClick={() => setPicked(item.id)}
              >
                <StoneMark stone={item.stoneId} width={36} />
                <span>{item.title}</span>
              </button>
            ))}
            <button type="button" className={!picked || picked === "quick" ? "on" : ""} onClick={() => setPicked("quick")}>
              <StoneMark stone="make" width={36} />
              <span>Quick carve</span>
            </button>
          </div>
          <label className="field chip-note">
            <span>Session note</span>
            <input value={note} maxLength={140} placeholder="Optional, one line" onChange={(event) => onNote(event.target.value.slice(0, 140))} />
          </label>
          <button
            className="pill-btn lime chip-start"
            type="button"
            disabled={busy || !board}
            onClick={() => {
              setError(null);
              const start = !stone ? onStartQuick(note) : onStartMega(stone.id, stone.title);
              void start.catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not start carving."));
            }}
          >
            Start carving
          </button>
        </>
      )}
      {error ? <div className="error">{error}</div> : null}
    </div>
  );
}
