"use client";

import { useEffect, useRef } from "react";
import { playStoneLand } from "@/lib/stone-feel";
import { resolveStoneId, stoneArt, stoneSrc } from "@/lib/stones";

type Point = { x: number; y: number };

export type CairnPiece = {
  id: string;
  stone: string;
  label: string;
};

type Placement = {
  id: string;
  label: string;
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  degrees: number;
};

function heightAt(x: number, line: Point[]): number | null {
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i]!;
    const b = line[i + 1]!;
    if (x >= a.x && x <= b.x && b.x > a.x) return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
  }
  return null;
}

function layout(pieces: CairnPiece[], bounds: { width: number; height: number }, seed = 0) {
  if (pieces.length === 0 || bounds.width <= 0 || bounds.height <= 0) {
    return { ceiling: 0, placements: [] as Placement[] };
  }
  const shifts = [0, -0.045, 0.038, 0.074, -0.012, -0.058, 0.016, -0.02];
  const tilts = [0, -3.8, 4.8, -3.4, 3, -5.2, 2.1, -1.7];
  const widths = [1, 0.86, 0.77, 0.65, 0.61, 0.57, 0.52, 0.49];
  const baseWidth = Math.min(176, bounds.width * 0.64);
  const layers: { x: number; y: number; width: number; height: number; angle: number; top: Point[]; id: string; label: string; src: string }[] = [];
  let ceiling = 0;

  pieces.forEach((piece, index) => {
    const id = resolveStoneId(piece.stone);
    const art = stoneArt(id);
    const slot = index === 0 ? 0 : 1 + ((index - 1) % 7 + Math.abs(seed % 7)) % 7;
    const width = baseWidth * widths[Math.min(index, widths.length - 1)]!;
    const height = (width * art.height) / art.width;
    const x = baseWidth * shifts[slot]!;
    const angle = tilts[slot]!;
    const radians = (angle * Math.PI) / 180;
    const c = Math.cos(radians);
    const s = Math.sin(radians);
    const project = (profile: number[]) =>
      profile
        .flatMap((value, offset) => {
          if (value < 0) return [];
          const dx = ((offset + 1) / (profile.length + 1) - 0.5) * width;
          const dy = (value - 0.5) * height;
          return [{ x: x + c * dx - s * dy, y: s * dx + c * dy }];
        })
        .sort((a, b) => a.x - b.x);
    const top = project(art.top);
    const bottom = project(art.base);
    let y = -(Math.max(...bottom.map((point) => point.y), height / 2));
    const previous = layers.at(-1);
    if (previous) {
      const contacts = [...previous.top, ...bottom].flatMap((point) => {
        const above = heightAt(point.x, previous.top);
        const below = heightAt(point.x, bottom);
        return above == null || below == null ? [] : [above - below];
      });
      y = (contacts.length ? Math.min(...contacts) : previous.y - (previous.height + height) / 2) + 0.045 * height;
    }
    const placedTop = top.map((point) => ({ x: point.x, y: point.y + y }));
    ceiling = Math.min(ceiling, ...placedTop.map((point) => point.y), y - height / 2);
    layers.push({ x, y, width, height, angle, top: placedTop, id: piece.id, label: piece.label, src: stoneSrc(id) });
  });

  const scale = Math.min(1, bounds.height / Math.max(1, -ceiling + 4));
  return {
    ceiling,
    placements: layers.map((layer) => ({
      id: layer.id,
      label: layer.label,
      src: layer.src,
      x: bounds.width / 2 + layer.x * scale,
      y: bounds.height + layer.y * scale,
      width: layer.width * scale,
      height: layer.height * scale,
      degrees: layer.angle,
    })),
  };
}

export function StoneCairn({
  pieces,
  width = 280,
  height,
  seed = 0,
  selectedId,
  onSelect,
}: {
  pieces: CairnPiece[];
  width?: number;
  height?: number;
  seed?: number;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}) {
  const probe = layout(pieces, { width, height: 8000 }, seed);
  const natural = Math.max(96, Math.ceil(-probe.ceiling + 14));
  const boxH = height ?? natural;
  const placed = layout(pieces, { width, height: boxH }, seed).placements;
  const unit = placed[0]?.width ?? 0;
  const seen = useRef(pieces.length);

  useEffect(() => {
    if (pieces.length > seen.current) playStoneLand();
    seen.current = pieces.length;
  }, [pieces.length]);

  return (
    <div className="stone-cairn" style={{ width, maxWidth: "100%", height: boxH }}>
      {placed[0] ? (
        <>
          <i className="stone-cairn-cast" style={{ width: unit * 1.16, height: unit * 0.12, left: placed[0].x, bottom: 2 }} />
          <i className="stone-cairn-contact" style={{ width: unit * 0.88, height: unit * 0.06, left: placed[0].x, bottom: 6 }} />
        </>
      ) : null}
      {placed.map((piece, index) => {
        const body = (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={piece.src} alt="" width={piece.width} height={piece.height} draggable={false} />
        );
        const style = {
          width: piece.width,
          height: piece.height,
          left: piece.x,
          top: piece.y,
          transform: `translate(-50%, -50%) rotate(${piece.degrees}deg)`,
          zIndex: index + 1,
        };
        if (!onSelect) {
          return (
            <span key={piece.id} className={`stone-cairn-piece${index === placed.length - 1 ? " settle" : ""}`} style={style}>
              {body}
            </span>
          );
        }
        return (
          <button
            key={piece.id}
            type="button"
            className={`stone-cairn-piece${selectedId === piece.id ? " on" : ""}${index === placed.length - 1 ? " settle" : ""}`}
            style={style}
            aria-label={piece.label}
            onClick={() => onSelect(piece.id)}
          >
            {body}
          </button>
        );
      })}
    </div>
  );
}
