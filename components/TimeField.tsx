"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatStartLabel } from "@/lib/time";

const ITEM = 40;
const HOURS = Array.from({ length: 12 }, (_, index) => index + 1);
const MINUTES = Array.from({ length: 60 }, (_, index) => index);
const PERIODS = ["AM", "PM"] as const;

function partsFrom(date: Date) {
  const hour24 = date.getHours();
  return {
    hour: hour24 % 12 === 0 ? 12 : hour24 % 12,
    minute: date.getMinutes(),
    period: hour24 >= 12 ? "PM" : "AM",
  } as const;
}

function applyParts(base: Date, hour: number, minute: number, period: "AM" | "PM") {
  const next = new Date(base);
  let hour24 = hour % 12;
  if (period === "PM") hour24 += 12;
  next.setHours(hour24, minute, 0, 0);
  return next;
}

function clampToMax(date: Date, max?: Date) {
  if (max && date.getTime() > max.getTime()) return new Date(max);
  return date;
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
          window.clearTimeout((scroller.current as HTMLDivElement & { _snap?: number })._snap);
          (scroller.current as HTMLDivElement & { _snap?: number })._snap = window.setTimeout(settle, 80);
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

export function TimeField({
  label,
  value,
  onChange,
  max,
}: {
  label: string;
  value: Date;
  onChange: (next: Date) => void;
  max?: Date;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const parts = useMemo(() => partsFrom(draft), [draft]);

  function openSheet() {
    setDraft(new Date(value));
    setOpen(true);
  }

  function setParts(next: Partial<{ hour: number; minute: number; period: "AM" | "PM" }>) {
    const merged = { ...parts, ...next };
    setDraft(clampToMax(applyParts(draft, merged.hour, merged.minute, merged.period), max));
  }

  function nudge(minutes: number) {
    setDraft(clampToMax(new Date(draft.getTime() + minutes * 60_000), max));
  }

  return (
    <div className="time-row">
      <span className="time-label">{label}</span>
      <button className="time-link" type="button" aria-label={`Edit ${label}`} onClick={openSheet}>
        {formatStartLabel(value)}
      </button>
      {open ? (
        <div className="wheel-back" role="dialog" aria-label={`Edit ${label}`}>
          <div className="wheel-sheet">
            <div className="wheel-head">
              <button type="button" className="wheel-cancel" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <div className="wheel-title">{label}</div>
              <button
                type="button"
                className="wheel-done"
                onClick={() => {
                  onChange(clampToMax(draft, max ?? new Date()));
                  setOpen(false);
                }}
              >
                Done
              </button>
            </div>
            <div className="wheel-pills">
              <button type="button" onClick={() => nudge(-15)}>
                −15m
              </button>
              <button type="button" onClick={() => nudge(-5)}>
                −5m
              </button>
              <button type="button" onClick={() => nudge(5)}>
                +5m
              </button>
              <button
                type="button"
                onClick={() => setDraft(clampToMax(new Date(), max))}
              >
                Now
              </button>
            </div>
            <div className="wheel-stage">
              <div className="wheel-band" />
              <WheelColumn values={HOURS} value={parts.hour} label="Hour" onChange={(hour) => setParts({ hour: Number(hour) })} />
              <WheelColumn
                values={MINUTES}
                value={parts.minute}
                label="Minute"
                format={(item) => String(item).padStart(2, "0")}
                onChange={(minute) => setParts({ minute: Number(minute) })}
              />
              <WheelColumn
                values={PERIODS}
                value={parts.period}
                label="AM or PM"
                onChange={(period) => setParts({ period: period as "AM" | "PM" })}
              />
            </div>
            <div className="wheel-preview">{formatStartLabel(draft)}</div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
