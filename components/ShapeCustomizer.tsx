"use client";

import { STONE_DESIGNS, resolveStoneId } from "@/lib/stones";
import { StoneMark } from "./StoneMark";

export function ShapeCustomizer({
  shape,
  color,
  onShape,
}: {
  shape: string;
  color: string;
  onShape: (shape: string) => void;
  onColor?: (color: string) => void;
}) {
  const current = resolveStoneId(shape);
  return (
    <div className="shape-customizer">
      <div className="shape-preview">
        <StoneMark stone={current} width={120} />
      </div>
      <div className="stone-grid">
        {STONE_DESIGNS.map((stone) => (
          <button
            key={stone.id}
            type="button"
            className={`shape-pick${current === stone.id ? " on" : ""}`}
            aria-label={stone.label}
            onClick={() => onShape(stone.id)}
          >
            <StoneMark stone={stone.id} width={64} />
            <span>{stone.label}</span>
          </button>
        ))}
      </div>
      <input type="hidden" value={color} readOnly />
    </div>
  );
}
