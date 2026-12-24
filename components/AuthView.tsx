"use client";

import { useState } from "react";
import { api } from "@/lib/client";

export function AuthView({
  needsSetup,
  onSignedIn,
}: {
  needsSetup: boolean;
  onSignedIn: () => Promise<void> | void;
}) {
  const [mode, setMode] = useState<"signin" | "signup">(needsSetup ? "signup" : "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setup = needsSetup;
  const creating = setup || mode === "signup";

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const path = setup ? "/api/auth/setup" : creating ? "/api/auth/signup" : "/api/auth/login";
      await api(path, { method: "POST", body: JSON.stringify({ email, password }) });
      await onSignedIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not continue.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-dots" />
      <div className="phone">
        <div className="auth-screen">
          <div className="auth-mark">Good Blocks</div>
          <h1>{setup ? "Claim your Good Blocks" : creating ? "Create your account" : "Sign in"}</h1>
          <p>
            {setup
              ? "This keeps your blocks private once Good Blocks is open on the web. Your existing log stays with this account."
              : creating
                ? "A fresh set of Good Blocks, kept to this account."
                : "Your blocks stay with this account."}
          </p>

          {!setup ? (
            <div className="auth-toggle" role="tablist" aria-label="Account">
              <button type="button" className={mode === "signin" ? "on" : ""} onClick={() => setMode("signin")}>
                Sign in
              </button>
              <button type="button" className={mode === "signup" ? "on" : ""} onClick={() => setMode("signup")}>
                Create account
              </button>
            </div>
          ) : null}

          <form
            className="auth-form"
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            <label className="field">
              <span>Email</span>
              <input
                type="email"
                autoComplete="username"
                inputMode="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label className="field">
              <span>Password</span>
              <input
                type="password"
                autoComplete={creating ? "new-password" : "current-password"}
                placeholder={creating ? "At least 8 characters" : "Your password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            {error ? <div className="error auth-error">{error}</div> : null}
            <button className="cta" type="submit" disabled={busy || email.trim().length === 0 || password.length < 8}>
              {setup ? "Claim Good Blocks" : creating ? "Create account" : "Sign in"}
            </button>
          </form>
          <p className="auth-foot">Time blocking for life.</p>
        </div>
      </div>
    </>
  );
}
