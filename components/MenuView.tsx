"use client";

import { useState } from "react";
import { CATEGORIES, CATEGORY_BY_ID } from "@/lib/catalog";
import type { Activity, CategoryId } from "@/lib/types";
import { ActivityIcon } from "./Icons";

export function MenuView({
  activities,
  hasDemo,
  busy,
  error,
  onEditPins,
  onAdd,
  onRemove,
  onExport,
  onLoadDemo,
  onClearDemo,
}: {
  activities: Activity[];
  hasDemo: boolean;
  busy: boolean;
  error: string | null;
  onEditPins: () => void;
  onAdd: (name: string, category: CategoryId) => void;
  onRemove: (activity: Activity) => void;
  onExport: (format: "json" | "csv") => void;
  onLoadDemo: () => void;
  onClearDemo: () => void;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<CategoryId>("body");
  const custom = activities.filter((activity) => activity.custom && !activity.archived);
  const visible = activities.filter((activity) => !activity.archived).length;

  return (
    <div className="screen">
      <div className="page-hdr">
        <div className="page-title">Menu</div>
      </div>

      <div className="menu-card">
        <h2>Good Blocks</h2>
        <p>Toggle which of your good-for-me activities show on Home. Any number is fine.</p>
        <div className="menu-actions">
          <button className="pill-btn lime" type="button" onClick={onEditPins}>
            Edit Good Blocks
          </button>
        </div>
      </div>

      <div className="menu-card">
        <h2>Activities</h2>
        <p>{visible} activities across the four groups. Add one of your own if a block is missing.</p>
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
                <span style={{ color: CATEGORY_BY_ID[activity.category].color, display: "flex" }}>
                  <ActivityIcon name={activity.icon} size={18} />
                </span>
                <span className="grow">{activity.name}</span>
                <button type="button" onClick={() => onRemove(activity)}>
                  Remove
                </button>
              </div>
            ))}
          </div>
        ) : null}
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
        Blocks are options. Log what you did, and leave the rest.
      </p>
    </div>
  );
}
