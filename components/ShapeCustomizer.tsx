"use client";

import { BLOCK_SHAPES, MINERAL_COLORS, resolveShape } from "@/lib/shapes";
import { BlockShape3D } from "./BlockShape3D";

export function ShapeCustomizer({
  shape,
  color,
  onShape,
  onColor,
}: {
  shape: string;
  color: string;
  onShape: (shape: string) => void;
  onColor: (color: string) => void;
}) {
  const current = resolveShape(shape);
  return (
    <div className="shape-customizer">
      <div className="shape-preview">
        <BlockShape3D shape={current} color={color} size={96} />
      </div>
      <div className="shape-grid">
        {BLOCK_SHAPES.map((item) => (
          <button
            key={item}
            type="button"
            className={`shape-pick${current === item ? " on" : ""}`}
            aria-label={item}
            onClick={() => onShape(item)}
          >
            <BlockShape3D shape={item} color={color} size={40} />
          </button>
        ))}
      </div>
      <div className="color-grid">
        {MINERAL_COLORS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`color-pick${color.toLowerCase() === item.hex.toLowerCase() ? " on" : ""}`}
            style={{ background: item.hex }}
            aria-label={item.id}
            onClick={() => onColor(item.hex)}
          />
        ))}
      </div>
    </div>
  );
}
