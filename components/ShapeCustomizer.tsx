"use client";

import { BLOCK_SHAPES, MINERAL_COLORS } from "@/lib/shapes";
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
  return (
    <div className="shape-customizer">
      <div className="shape-preview">
        <BlockShape3D shape={shape} color={color} size={88} />
      </div>
      <div className="shape-grid">
        {BLOCK_SHAPES.map((item) => (
          <button
            key={item}
            type="button"
            className={`shape-pick${shape === item ? " on" : ""}`}
            aria-label={item}
            onClick={() => onShape(item)}
          >
            <BlockShape3D shape={item} color={color} size={36} />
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
