"use client";

import { CloseIcon } from "./Icons";

export function WalkSettingsSheet({
  autoTrack,
  hasApiToken,
  issuedToken,
  busy,
  onClose,
  onToggle,
  onIssueToken,
}: {
  autoTrack: boolean;
  hasApiToken: boolean;
  issuedToken: string | null;
  busy: boolean;
  onClose: () => void;
  onToggle: (enabled: boolean) => void;
  onIssueToken: () => void;
}) {
  return (
    <div className="sheet" role="dialog" aria-label="Walk settings">
      <div className="sheet-inner">
        <div className="nav">
          <button className="ghost" type="button" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
          <div className="ti">Walk settings</div>
          <div className="ghost" />
        </div>
        <div className="sheet-scroll">
          <div className="menu-card" style={{ margin: "0 0 12px" }}>
            <h2>Apple Health sync</h2>
            <p>
              A personal sync token lets your assistant read Apple Health steps for each walk window and save them here.
              The token is shown once.
            </p>
            <div className="menu-actions">
              <button className="pill-btn lime" type="button" disabled={busy} onClick={() => onToggle(!autoTrack)}>
                {autoTrack ? "Auto-track is on" : "Enable Apple Health sync"}
              </button>
              <button className="pill-btn" type="button" disabled={busy} onClick={onIssueToken}>
                {hasApiToken || issuedToken ? "Make a new token" : "Create sync token"}
              </button>
            </div>
            {issuedToken ? (
              <label className="field" style={{ marginTop: 12 }}>
                <span>Sync token</span>
                <input readOnly value={issuedToken} aria-label="Sync token" />
              </label>
            ) : hasApiToken ? (
              <p className="hint" style={{ margin: "12px 0 0" }}>
                A sync token is already saved. Make a new one if you need to copy it again.
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
