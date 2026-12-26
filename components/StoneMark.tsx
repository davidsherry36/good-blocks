"use client";

import { resolveStoneId, stoneArt, stoneSrc } from "@/lib/stones";
import { useStoneFinish } from "./StoneFinish";

export function StoneMark({
  stone,
  size = 48,
  width,
  building = false,
}: {
  stone: string;
  size?: number;
  width?: number;
  height?: number;
  building?: boolean;
  shadow?: boolean;
}) {
  const { finish } = useStoneFinish();
  const id = resolveStoneId(stone);
  const art = stoneArt(id, finish);
  const w = width ?? size;
  const h = Math.round(w * (art.height / art.width));
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={`stone-mark${building ? " building" : ""}`}
      src={stoneSrc(id, finish)}
      alt=""
      width={w}
      height={h}
      style={{ width: w, height: h }}
      draggable={false}
    />
  );
}
