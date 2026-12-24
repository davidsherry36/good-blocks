"use client";

import { CATEGORIES } from "@/lib/catalog";
import type { Activity } from "@/lib/types";
import { ActivityIcon } from "./Icons";

export function ActivityPicker({
  activities,
  selectedId,
  onSelect,
}: {
  activities: Activity[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const visible = activities.filter((activity) => !activity.archived);
  return (
    <>
      {CATEGORIES.map((category) => {
        const items = visible.filter((activity) => activity.category === category.id);
        if (items.length === 0) return null;
        return (
          <div className="grp" key={category.id}>
            <div className="gh" style={{ color: category.color }}>
              <i style={{ background: category.color }} />
              {category.name}
            </div>
            <div className="chips">
              {items.map((activity) => {
                const on = activity.id === selectedId;
                return (
                  <button
                    key={activity.id}
                    type="button"
                    className={`chip${on ? " on" : ""}`}
                    style={on ? { background: category.color, borderColor: category.color } : undefined}
                    onClick={() => onSelect(activity.id)}
                  >
                    <span className="ci" style={{ color: on ? "#fff" : category.color, display: "flex" }}>
                      <ActivityIcon name={activity.icon} size={18} />
                    </span>
                    {activity.name}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
}
