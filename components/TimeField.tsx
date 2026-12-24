"use client";

import { useRef } from "react";
import { formatStartLabel, fromDateTimeLocal, toDateTimeLocal } from "@/lib/time";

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
  const input = useRef<HTMLInputElement>(null);

  function openPicker() {
    const node = input.current;
    if (!node) return;
    if (typeof node.showPicker === "function") {
      try {
        node.showPicker();
        return;
      } catch {
        // Safari can throw if the picker is already opening.
      }
    }
    node.focus();
    node.click();
  }

  return (
    <div className="time-row">
      <span className="time-label">{label}</span>
      <button className="time-link" type="button" onClick={openPicker}>
        {formatStartLabel(value)}
      </button>
      <input
        ref={input}
        className="time-native"
        type="datetime-local"
        value={toDateTimeLocal(value)}
        max={max ? toDateTimeLocal(max) : undefined}
        aria-label={label}
        onChange={(event) => {
          const next = fromDateTimeLocal(event.target.value);
          if (next) onChange(next);
        }}
      />
    </div>
  );
}
