"use client";

import { useState } from "react";
import { CATEGORIES, CATEGORY_BY_ID, defaultMinutesFor } from "@/lib/catalog";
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
    const next = selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id];
    setSelected(next);
    onSave(next);
  }

  function move(id: string, dir: -1 | 1) {
    const index = selected.indexOf(id);
    const nextIndex = index + dir;
    if (index < 0 || nextIndex < 0 || nextIndex >= selected.length) return;
    const copy = [...selected];
    const [item] = copy.splice(index, 1);
    copy.splice(nextIndex, 0, item!);
    setSelected(copy);
    onSave(copy);
  }

  return (
    <div className="sheet" role="dialog" aria-label="Good Blocks">
      <div className="sheet-inner">
        <div className="nav">
          <button className="ghost" type="button" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
          <div className="ti">Good Blocks</div>
          <div className="ghost" />
        </div>
        <div className="sheet-scroll">
          <p className="hint">Turn a block on to pin it to Home. All 18 defaults are here, plus any you add.</p>
          {CATEGORIES.map((category) => {
            const items = visible.filter((activity) => activity.category === category.id);
            if (items.length === 0) return null;
            return (
              <div className="menu-card" key={category.id} style={{ marginTop: 10 }}>
                <div className="gh" style={{ color: category.ink, display: "flex", gap: 7, alignItems: "center", fontWeight: 500, fontSize: 13, marginBottom: 6 }}>
                  <i style={{ width: 10, height: 10, borderRadius: 50, background: category.color, display: "block", boxShadow: "inset 1px 1px 0 rgba(255,255,255,0.45)" }} />
                  {category.name}
                </div>
                {items.map((activity) => {
                  const on = selected.includes(activity.id);
                  const color = CATEGORY_BY_ID[activity.category];
                  return (
                    <div className="pin-row" key={activity.id}>
                      <span className="pin-ic" style={{ background: color.tint, color: color.color }}>
                        <ActivityIcon name={activity.icon} size={16} />
                      </span>
                      <span className="grow">
                        {activity.name}
                        <small>{defaultMinutesFor(activity.slug)}m default</small>
                      </span>
                      {on ? (
                        <span className="ord">
                          <button type="button" aria-label="Move up" onClick={() => move(activity.id, -1)}>
                            ↑
                          </button>
                          <button type="button" aria-label="Move down" onClick={() => move(activity.id, 1)}>
                            ↓
                          </button>
                        </span>
                      ) : null}
                      <button
                        className={`switch${on ? " on" : ""}`}
                        type="button"
                        role="switch"
                        aria-checked={on}
                        aria-label={`${on ? "Unpin" : "Pin"} ${activity.name}`}
                        disabled={busy}
                        onClick={() => toggle(activity.id)}
                      >
                        <i />
                      </button>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
