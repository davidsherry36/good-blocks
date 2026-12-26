"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import type { TickTickStatus } from "@/lib/ticktick";

export function TickTickSettings({
  busy,
  onOpenTasks,
  onChanged,
}: {
  busy: boolean;
  onOpenTasks: () => void;
  onChanged: () => void;
}) {
  const [status, setStatus] = useState<TickTickStatus | null>(null);
  const [token, setToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  async function refresh() {
    const next = await api<TickTickStatus>("/api/ticktick/status");
    setStatus(next);
  }

  useEffect(() => {
    let cancelled = false;
    api<TickTickStatus>("/api/ticktick/status")
      .then((next) => {
        if (!cancelled) setStatus(next);
      })
      .catch(() => {
        if (!cancelled) setError("Could not check TickTick.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function connect(body: Record<string, unknown>) {
    setWorking(true);
    setError(null);
    try {
      await api("/api/ticktick/connect", { method: "POST", body: JSON.stringify(body) });
      setToken("");
      await refresh();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not connect TickTick.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className="menu-card">
      <h2>TickTick</h2>
      <p>
        {status?.connected
          ? status.source === "mock"
            ? "Sample tasks are on, so you can try timing and checking off."
            : "Open tasks can become a Good Block, then check off when you finish."
          : "Connect when you want your open tasks nearby. Nothing on Home changes until you do."}
      </p>
      {status?.connected ? (
        <div className="menu-actions">
          <button className="pill-btn lime" type="button" onClick={onOpenTasks}>
            Open tasks
          </button>
          <button
            className="pill-btn"
            type="button"
            disabled={busy || working}
            onClick={() => {
              setWorking(true);
              api("/api/ticktick/disconnect", { method: "POST", body: JSON.stringify({}) })
                .then(() => refresh())
                .then(onChanged)
                .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not disconnect TickTick."))
                .finally(() => setWorking(false));
            }}
          >
            Disconnect
          </button>
        </div>
      ) : (
        <>
          <div className="menu-actions">
            {status?.oauthAvailable ? (
              <a className="pill-btn lime" href="/api/ticktick/oauth">
                Connect TickTick
              </a>
            ) : (
              <button className="pill-btn lime" type="button" disabled>
                Connect TickTick
              </button>
            )}
            {status?.envTokenAvailable ? (
              <button className="pill-btn" type="button" disabled={working} onClick={() => void connect({ useEnv: true })}>
                Use saved token
              </button>
            ) : null}
            <button className="pill-btn" type="button" disabled={working} onClick={() => void connect({ mock: true })}>
              Try sample tasks
            </button>
          </div>
          {!status?.oauthAvailable ? (
            <p className="hint">OAuth can wait. A personal TickTick API token works too.</p>
          ) : null}
          <label className="field" style={{ marginTop: 12 }}>
            <span>TickTick API token</span>
            <input
              value={token}
              type="password"
              autoComplete="off"
              placeholder="Paste a token if you prefer"
              aria-label="TickTick API token"
              onChange={(event) => setToken(event.target.value)}
            />
          </label>
          <div className="menu-actions">
            <button
              className="pill-btn"
              type="button"
              disabled={working || token.trim().length === 0}
              onClick={() => void connect({ token: token.trim() })}
            >
              Save token
            </button>
          </div>
        </>
      )}
      {error ? <div className="error">{error}</div> : null}
    </div>
  );
}
