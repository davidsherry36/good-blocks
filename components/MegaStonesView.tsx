"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import type { MegaBoard, MegaKind, MegaStone } from "@/lib/mega";
import { StoneMark } from "./StoneMark";

function progressLine(stone: MegaStone): string {
  const sessions = stone.sessions.length;
  const done = stone.milestones.filter((item) => item.done).length;
  const bits = [
    sessions === 0 ? "No sessions yet" : `${sessions} ${sessions === 1 ? "session" : "sessions"} · ${stone.minutes} min`,
  ];
  if (stone.milestones.length > 0) bits.push(`${done}/${stone.milestones.length} milestones`);
  return bits.join(" · ");
}

export function MegaStonesView({
  busy,
  onChip,
  onLogged,
}: {
  busy: boolean;
  onChip: (megaId: string, title: string) => void;
  onLogged: () => Promise<void>;
}) {
  const [board, setBoard] = useState<MegaBoard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<MegaKind>("creative");
  const [horizon, setHorizon] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [aim, setAim] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [milestone, setMilestone] = useState("");
  const [minutes, setMinutes] = useState("25");
  const [note, setNote] = useState("");
  const [working, setWorking] = useState(false);

  async function refresh() {
    const next = await api<MegaBoard>("/api/mega");
    setBoard(next);
    setError(null);
  }

  useEffect(() => {
    let cancelled = false;
    api<MegaBoard>("/api/mega")
      .then((next) => {
        if (!cancelled) setBoard(next);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load Mega Stones.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function run(body: Record<string, unknown>) {
    setWorking(true);
    setError(null);
    try {
      const result = await api<{ board?: MegaBoard }>("/api/mega", { method: "POST", body: JSON.stringify(body) });
      if (result.board) setBoard(result.board);
      else await refresh();
      await onLogged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update that Mega Stone.");
    } finally {
      setWorking(false);
    }
  }

  const locked = busy || working;

  return (
    <div className="screen mega-screen">
      <div className="page-hdr">
        <div>
          <div className="mega-kicker">Long projects</div>
          <h1>Mega Stones</h1>
        </div>
        <button className="pill-btn" type="button" onClick={() => setCreating((value) => !value)}>
          {creating ? "Close" : "New"}
        </button>
      </div>
      <p className="mega-lead">A monument for a project that takes more than one sitting.</p>

      {creating ? (
        <form
          className="mega-form"
          onSubmit={(event) => {
            event.preventDefault();
            void run({ action: "create", title, kind, horizon, targetDate, aim }).then(() => {
              setTitle("");
              setHorizon("");
              setTargetDate("");
              setAim("");
              setCreating(false);
            });
          }}
        >
          <label className="field">
            <span>Title</span>
            <input value={title} maxLength={80} onChange={(event) => setTitle(event.target.value)} placeholder="Holiday gift for Mom" />
          </label>
          <div className="mega-kind" role="group" aria-label="Kind">
            <button type="button" className={kind === "creative" ? "on" : ""} onClick={() => setKind("creative")}>
              Creative
            </button>
            <button type="button" className={kind === "community" ? "on" : ""} onClick={() => setKind("community")}>
              Community
            </button>
          </div>
          <label className="field">
            <span>Horizon</span>
            <input value={horizon} maxLength={40} onChange={(event) => setHorizon(event.target.value)} placeholder="3 months, optional" />
          </label>
          <label className="field">
            <span>Target date</span>
            <input type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} />
          </label>
          <label className="field">
            <span>Aim</span>
            <input value={aim} maxLength={160} onChange={(event) => setAim(event.target.value)} placeholder="Why this one matters, optional" />
          </label>
          <button className="pill-btn lime" type="submit" disabled={locked || !title.trim()}>
            Start Mega Stone
          </button>
        </form>
      ) : null}

      {error ? <div className="error">{error}</div> : null}

      <section className="mega-section">
        <h2>Active</h2>
        {board?.active.length ? (
          board.active.map((stone) => (
            <article key={stone.id} className="mega-monolith">
              <button className="mega-monolith-face" type="button" onClick={() => setOpenId((current) => (current === stone.id ? null : stone.id))}>
                <span className="mega-niche">
                  <StoneMark stone={stone.stoneId} width={108} />
                </span>
                <span className="mega-plaque">
                  <small>{stone.kind === "community" ? "Community monument" : "Creative monument"}</small>
                  <b>{stone.title}</b>
                  {stone.aim ? <em>{stone.aim}</em> : null}
                  <small>
                    {stone.horizon || "In progress"}
                    {stone.targetDate ? ` · ${stone.targetDate}` : ""}
                    {` · ${progressLine(stone)}`}
                  </small>
                </span>
              </button>
              <div className="mega-actions">
                <button
                  className="pill-btn lime"
                  type="button"
                  disabled={locked}
                  onClick={() => onChip(stone.id, stone.title)}
                >
                  Chip away
                </button>
                <button className="pill-btn" type="button" disabled={locked} onClick={() => setOpenId(stone.id)}>
                  Log session
                </button>
                <button className="pill-btn" type="button" disabled={locked} onClick={() => void run({ action: "seal", id: stone.id })}>
                  Seal
                </button>
              </div>
              {openId === stone.id ? (
                <div className="mega-detail">
                  <form
                    className="mega-inline"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void run({ action: "session", id: stone.id, minutes: Number(minutes), note }).then(() => setNote(""));
                    }}
                  >
                    <input
                      aria-label="Session minutes"
                      inputMode="numeric"
                      value={minutes}
                      onChange={(event) => setMinutes(event.target.value)}
                    />
                    <input
                      aria-label="Session note"
                      value={note}
                      maxLength={140}
                      placeholder="What moved this session"
                      onChange={(event) => setNote(event.target.value)}
                    />
                    <button className="pill-btn" type="submit" disabled={locked}>
                      Save session
                    </button>
                  </form>
                  <ul className="mega-milestones">
                    {stone.milestones.map((item) => (
                      <li key={item.id}>
                        <button type="button" className={item.done ? "on" : ""} onClick={() => void run({ action: "toggle", id: stone.id, milestoneId: item.id })}>
                          {item.done ? "Done" : "Open"} · {item.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                  <form
                    className="mega-inline"
                    onSubmit={(event) => {
                      event.preventDefault();
                      if (!milestone.trim()) return;
                      void run({ action: "milestone", id: stone.id, title: milestone }).then(() => setMilestone(""));
                    }}
                  >
                    <input
                      aria-label="New milestone"
                      value={milestone}
                      maxLength={80}
                      placeholder="Add a milestone"
                      onChange={(event) => setMilestone(event.target.value)}
                    />
                    <button className="pill-btn" type="submit" disabled={locked || !milestone.trim()}>
                      Add
                    </button>
                  </form>
                  {stone.sessions.slice(0, 4).map((session) => (
                    <p key={session.id} className="mega-session">
                      {session.minutes} min{session.note ? ` · ${session.note}` : ""}
                    </p>
                  ))}
                </div>
              ) : null}
            </article>
          ))
        ) : (
          <p className="hint">{board ? "No active Mega Stone yet." : "Loading Mega Stones…"}</p>
        )}
      </section>

      <section className="mega-section">
        <h2>Loose Ideas</h2>
        <p className="mega-lead">Sparks, not started yet.</p>
        {board?.ideas.length ? (
          board.ideas.map((stone) => (
            <article key={stone.id} className="mega-idea">
              <i className="mega-seed" aria-hidden="true" />
              <span>
                <b>{stone.title}</b>
                <small>
                  Uncarved idea · {stone.kind === "community" ? "Community" : "Creative"}
                  {stone.horizon ? ` · ${stone.horizon}` : ""}
                </small>
              </span>
              <button className="pill-btn" type="button" disabled={locked} onClick={() => void run({ action: "promote", id: stone.id })}>
                Promote
              </button>
            </article>
          ))
        ) : (
          <p className="hint">The shelf is clear.</p>
        )}
      </section>

      {board?.sealed.length ? (
        <section className="mega-section">
          <h2>Carved</h2>
          <div className="mega-sealed">
            {board.sealed.map((stone) => (
              <div key={stone.id} className="mega-monument">
                <span className="mega-seal">Carved</span>
                <span className="mega-niche">
                  <StoneMark stone={stone.stoneId} width={120} />
                </span>
                <b>{stone.title}</b>
                {stone.aim ? <em>{stone.aim}</em> : null}
                <small>{stone.minutes ? `${stone.minutes} min carved` : "Finished monument"}</small>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
