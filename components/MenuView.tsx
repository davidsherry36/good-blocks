"use client";

import { useState, useSyncExternalStore } from "react";
import {
  getAppearanceSnapshot,
  getServerAppearanceSnapshot,
  setAppearance,
  subscribeAppearance,
  type Appearance,
} from "@/lib/appearance";
import { CATEGORIES } from "@/lib/catalog";
import type { Activity, CategoryId } from "@/lib/types";
import { BlockShape3D } from "./BlockShape3D";
import { ShapeCustomizer } from "./ShapeCustomizer";
import { TickTickSettings } from "./TickTickSettings";
import { setStoneSoundEnabled, stoneSoundEnabled } from "@/lib/stone-feel";

const APPEARANCE_OPTIONS: { id: Appearance; label: string }[] = [
  { id: "system", label: "System" },
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

export function MenuView({
  onBack,
  activities,
  hasDemo,
  busy,
  error,
  onEditPins,
  onAdd,
  onLook,
  onRemove,
  onExport,
  onLoadDemo,
  onClearDemo,
  onOpenManifesto,
  onOpenWalkSettings,
  onOpenTickTick,
  onSignOut,
}: {
  onBack?: () => void;
  activities: Activity[];
  hasDemo: boolean;
  busy: boolean;
  error: string | null;
  onEditPins: () => void;
  onAdd: (name: string, category: CategoryId) => void;
  onLook: (activity: Activity, shape: string, color: string) => void;
  onRemove: (activity: Activity) => void;
  onExport: (format: "json" | "csv") => void;
  onLoadDemo: () => void;
  onClearDemo: () => void;
  onOpenManifesto: () => void;
  onOpenWalkSettings: () => void;
  onOpenTickTick: () => void;
  onSignOut: () => void;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<CategoryId>("body");
  const [editing, setEditing] = useState<Activity | null>(null);
  const [stoneSound, setStoneSound] = useState(() => stoneSoundEnabled());
  const appearance = useSyncExternalStore(subscribeAppearance, getAppearanceSnapshot, getServerAppearanceSnapshot);
  const appearanceIndex = APPEARANCE_OPTIONS.findIndex((option) => option.id === appearance);
  const custom = activities.filter((activity) => activity.custom && !activity.archived);
  const visible = activities.filter((activity) => !activity.archived);
  const current = editing ? activities.find((activity) => activity.id === editing.id) ?? editing : null;

  return (
    <div className="screen">
      <div className="page-hdr">
        {onBack ? (
          <button className="text-back" type="button" onClick={onBack}>
            Today
          </button>
        ) : null}
        <div className="page-title">Settings</div>
      </div>

      <div className="menu-card">
        <h2>Today stones</h2>
        <p>Choose which stones appear on Today.</p>
        <div className="menu-actions">
          <button className="pill-btn lime" type="button" onClick={onEditPins}>
            Edit Today stones
          </button>
        </div>
      </div>

      <div className="menu-card">
        <h2>Activities</h2>
        <p>{visible.length} activities across the four groups. Add one of your own if a block is missing.</p>
        <div className="look-list">
          {visible.map((activity) => (
            <button key={activity.id} type="button" className="look-row" onClick={() => setEditing(activity)}>
              <BlockShape3D shape={activity.shape} color={activity.color} size={36} />
              <span className="grow">{activity.name}</span>
              <span className="look-edit">Stone</span>
            </button>
          ))}
        </div>
        {current ? (
          <div className="look-editor">
            <div className="look-editor-head">
              <b>{current.name}</b>
              <button type="button" onClick={() => setEditing(null)}>
                Done
              </button>
            </div>
            <ShapeCustomizer
              shape={current.shape}
              color={current.color}
              onShape={(shape) => onLook(current, shape, current.color)}
              onColor={(color) => onLook(current, current.shape, color)}
            />
          </div>
        ) : null}
        <div className="fields" style={{ margin: "12px 0 0" }}>
          <label className="field">
            <span>Name</span>
            <input value={name} maxLength={60} placeholder="A block of your own" onChange={(event) => setName(event.target.value)} />
          </label>
        </div>
        <div className="chips" style={{ marginTop: 8 }}>
          {CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`chip${category === item.id ? " on" : ""}`}
              style={category === item.id ? { background: item.color, borderColor: item.color } : undefined}
              onClick={() => setCategory(item.id)}
            >
              {item.short}
            </button>
          ))}
        </div>
        <div className="menu-actions">
          <button
            className="pill-btn lime"
            type="button"
            disabled={busy || name.trim().length === 0}
            onClick={() => {
              onAdd(name.trim(), category);
              setName("");
            }}
          >
            Add activity
          </button>
        </div>
        {custom.length > 0 ? (
          <div style={{ marginTop: 8 }}>
            {custom.map((activity) => (
              <div className="custom-row" key={activity.id}>
                <BlockShape3D shape={activity.shape} color={activity.color} size={28} />
                <span className="grow">{activity.name}</span>
                <button type="button" onClick={() => onRemove(activity)}>
                  Remove
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <TickTickSettings busy={busy} onOpenTasks={onOpenTickTick} onChanged={() => undefined} />

      <div className="menu-card">
        <h2>Appearance</h2>
        <p>Follow the iPhone, or keep Good Blocks in Light or Dark.</p>
        <div
          className="seg compact appearance-seg"
          role="radiogroup"
          aria-label="Appearance"
          style={{ ["--seg-count" as string]: 3, ["--seg-index" as string]: Math.max(appearanceIndex, 0) }}
        >
          <i className="seg-thumb" />
          {APPEARANCE_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={appearance === option.id}
              className={appearance === option.id ? "on" : ""}
              onClick={() => setAppearance(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="menu-card">
        <h2>Stone sound</h2>
        <p>A quiet carved-stone clack when a block starts or lands.</p>
        <div className="menu-actions">
          <button
            className={`pill-btn${stoneSound ? " lime" : ""}`}
            type="button"
            aria-pressed={stoneSound}
            onClick={() => {
              const next = !stoneSound;
              setStoneSound(next);
              setStoneSoundEnabled(next);
            }}
          >
            {stoneSound ? "Sound on" : "Sound off"}
          </button>
        </div>
      </div>

      <div className="menu-card">
        <h2>Walks</h2>
        <p>Optional step notes for Go for a walk. Never a quota.</p>
        <div className="menu-actions">
          <button className="pill-btn" type="button" onClick={onOpenWalkSettings}>
            Walk settings
          </button>
        </div>
      </div>

      <div className="menu-card">
        <h2>Your logs</h2>
        <p>Export every saved block as a file you can keep.</p>
        <div className="menu-actions">
          <button className="pill-btn" type="button" onClick={() => onExport("json")}>
            Export JSON
          </button>
          <button className="pill-btn" type="button" onClick={() => onExport("csv")}>
            Export CSV
          </button>
        </div>
      </div>

      <div className="menu-card">
        <h2>Sample week</h2>
        <p>
          Load a sample stretch so Reports has something to show. Sample blocks stay separate from your own, and clearing
          them leaves your log as it was.
        </p>
        <div className="menu-actions">
          <button className="pill-btn lime" type="button" disabled={busy} onClick={onLoadDemo}>
            {hasDemo ? "Reload sample" : "Load sample"}
          </button>
          {hasDemo ? (
            <button className="pill-btn" type="button" disabled={busy} onClick={onClearDemo}>
              Clear sample
            </button>
          ) : null}
        </div>
      </div>

      {error ? <div className="error">{error}</div> : null}

      <p className="hint" style={{ marginBottom: 12 }}>
        Log what you did. Leave the rest.
      </p>
      <button className="manifesto-link" type="button" onClick={onOpenManifesto}>
        Manifesto
      </button>
      <button className="manifesto-link sign-out" type="button" onClick={onSignOut}>
        Sign out
      </button>
    </div>
  );
}
