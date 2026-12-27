"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { addDays, sameDay, startOfDay } from "@/lib/time";

const ITEM = 40;
const HOURS = Array.from({ length: 12 }, (_, index) => index + 1);
const MINUTES = Array.from({ length: 60 }, (_, index) => index);
const PERIODS = ["AM", "PM"] as const;

function dayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function dayLabel(date: Date, now: Date) {
  if (sameDay(date, now)) return "Today";
  return new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" }).format(date).replace(",", "");
}

function partsFrom(date: Date) {
  const hour24 = date.getHours();
  return {
    day: dayKey(date),
    hour: hour24 % 12 === 0 ? 12 : hour24 % 12,
    minute: date.getMinutes(),
    period: (hour24 >= 12 ? "PM" : "AM") as "AM" | "PM",
  };
}

function WheelColumn({
  values,
  value,
  label,
  format = (item) => String(item),
  onChange,
}: {
  values: readonly (string | number)[];
  value: string | number;
  label: string;
  format?: (item: string | number) => string;
  onChange: (next: string | number) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const lock = useRef(false);

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    const index = Math.max(0, values.indexOf(value));
    lock.current = true;
    node.scrollTop = index * ITEM;
    const handle = window.setTimeout(() => {
      lock.current = false;
    }, 80);
    return () => window.clearTimeout(handle);
  }, [value, values]);

  function settle() {
    const node = scroller.current;
    if (!node || lock.current) return;
    const index = Math.min(values.length - 1, Math.max(0, Math.round(node.scrollTop / ITEM)));
    const next = values[index]!;
    node.scrollTo({ top: index * ITEM, behavior: "smooth" });
    if (next !== value) onChange(next);
  }

  return (
    <div className="wheel-col" aria-label={label}>
      <div
        ref={scroller}
        className="wheel-scroll"
        onScroll={() => {
          const node = scroller.current as (HTMLDivElement & { _snap?: number }) | null;
          if (!node) return;
          window.clearTimeout(node._snap);
          node._snap = window.setTimeout(settle, 80);
        }}
        onTouchEnd={settle}
        onMouseUp={settle}
      >
        <div className="wheel-pad" />
        {values.map((item) => (
          <button
            key={String(item)}
            type="button"
            className={`wheel-item${item === value ? " on" : ""}`}
            onClick={() => onChange(item)}
          >
            {format(item)}
          </button>
        ))}
        <div className="wheel-pad" />
      </div>
    </div>
  );
}

export function WheelTimeSheet({
  title,
  value,
  max,
  onClose,
  onSave,
}: {
  title: string;
  value: Date;
  max?: Date;
  onClose: () => void;
  onSave: (next: Date) => void;
}) {
  const maxMs = max?.getTime() ?? 0;
  const now = useMemo(() => (maxMs ? new Date(maxMs) : new Date()), [maxMs]);
  const days = useMemo(() => {
    const today = startOfDay(now);
    return Array.from({ length: 14 }, (_, index) => addDays(today, index - 13));
  }, [now]);
  const dayKeys = days.map(dayKey);
  const [draft, setDraft] = useState(() => new Date(value));
  const parts = partsFrom(draft);

  function apply(next: Partial<ReturnType<typeof partsFrom>>) {
    const merged = { ...parts, ...next };
    const day = days.find((item) => dayKey(item) === merged.day) ?? startOfDay(draft);
    const nextDate = new Date(day);
    let hour24 = merged.hour % 12;
    if (merged.period === "PM") hour24 += 12;
    nextDate.setHours(hour24, merged.minute, 0, 0);
    if (nextDate.getTime() > now.getTime()) setDraft(new Date(now));
    else setDraft(nextDate);
  }

  return (
    <div className="wheel-back live-adjust-back" role="dialog" aria-label={title}>
      <div className="wheel-sheet time-wheel-sheet">
        <div className="time-wheel-title">{title}</div>
        <div className="wheel-stage time-wheel-stage">
          <div className="wheel-band" />
          <WheelColumn
            values={dayKeys}
            value={parts.day}
            label="Day"
            format={(item) => {
              const day = days.find((entry) => dayKey(entry) === item);
              return day ? dayLabel(day, now) : String(item);
            }}
            onChange={(day) => apply({ day: String(day) })}
          />
          <WheelColumn values={HOURS} value={parts.hour} label="Hour" onChange={(hour) => apply({ hour: Number(hour) })} />
          <WheelColumn
            values={MINUTES}
            value={parts.minute}
            label="Minute"
            format={(item) => String(item).padStart(2, "0")}
            onChange={(minute) => apply({ minute: Number(minute) })}
          />
          <WheelColumn
            values={PERIODS}
            value={parts.period}
            label="AM or PM"
            onChange={(period) => apply({ period: period as "AM" | "PM" })}
          />
        </div>
        <div className="time-wheel-actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="time-wheel-save" onClick={() => onSave(draft)}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
