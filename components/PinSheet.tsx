"use client";

import { useState } from "react";
import { CATEGORY_BY_ID } from "@/lib/catalog";
import type { Activity } from "@/lib/types";
import { ActivityIcon, CloseIcon } from "./Icons";

export function PinSheet({
  activities,
  pins,
  busy,
  onClose,
  onSave,
}: {
  activities: Activity[];
  pins: string[];
  busy: boolean;
  onClose: () => void;
  onSave: (ids: string[]) => void;
}) {
  const [selected, setSelected] = useState<string[]>(pins);
  const visible = activities.filter((activity) => !activity.archived);

  function toggle(id: string) {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  function move(id: string, dir: -1 | 1) {
    setSelected((current) => {
      const index = current.indexOf(id);
      const next = index + dir;
      if (index < 0 || next < 0 || next >= current.length) return current;
      const copy = [...current];
      const [item] = copy.splice(index, 1);
      copy.splice(next, 0, item!);
      return copy;
    });
  }

  return (
    <div className="sheet" role="dialog" aria-label="Edit pins">
      <div className="sheet-inner">
        <div className="nav">
          <button className="ghost" type="button" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
          <div className="ti">Pinned tiles</div>
          <div className="ghost" />
        </div>
        <div className="sheet-scroll">
          <p className="hint">Pinned activities show on Home. Use the arrows to set the order.</p>
          <div className="menu-card" style={{ marginTop: 10 }}>
            {selected.length === 0 ? <p>Nothing pinned yet.</p> : null}
            {selected.map((id) => {
              const activity = visible.find((item) => item.id === id);
              if (!activity) return null;
              const color = CATEGORY_BY_ID[activity.category];
              return (
                <div className="pin-row" key={id}>
                  <button className="check on" type="button" style={{ background: color.color }} onClick={() => toggle(id)} aria-label={`Unpin ${activity.name}`}>
                    ✓
                  </button>
                  <span className="grow">{activity.shortName}</span>
                  <span className="ord">
                    <button type="button" aria-label="Move up" onClick={() => move(id, -1)}>
                      ↑
                    </button>
                    <button type="button" aria-label="Move down" onClick={() => move(id, 1)}>
                      ↓
                    </button>
                  </span>
                </div>
              );
            })}
          </div>
          <div className="menu-card">
            {visible.map((activity) => {
              const on = selected.includes(activity.id);
              const color = CATEGORY_BY_ID[activity.category];
              return (
                <div className="pin-row" key={activity.id}>
                  <button
                    className={`check${on ? " on" : ""}`}
                    type="button"
                    style={on ? { background: color.color } : undefined}
                    onClick={() => toggle(activity.id)}
                    aria-label={on ? `Unpin ${activity.name}` : `Pin ${activity.name}`}
                  >
                    {on ? "✓" : ""}
                  </button>
                  <span style={{ color: color.color, display: "flex" }}>
                    <ActivityIcon name={activity.icon} size={18} />
                  </span>
                  <span className="grow">{activity.name}</span>
                </div>
              );
            })}
          </div>
        </div>
        <button className="cta" type="button" disabled={busy} onClick={() => onSave(selected)}>
          Save pins
        </button>
      </div>
    </div>
  );
}
