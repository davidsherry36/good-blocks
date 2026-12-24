"use client";

import { useId } from "react";
import { shadeHex, type BlockShape } from "@/lib/shapes";

type Faces = { top: string; left: string; right: string; extra?: string; rim?: string };

function shapePaths(shape: string): Faces {
  switch (shape as BlockShape) {
    case "arch":
      return {
        top: "M26 46c0-18 14-30 34-30s34 12 34 30c0 6-4 10-10 10H36c-6 0-10-4-10-10z",
        left: "M26 52v28c0 10 10 16 22 16h8V66c-12 0-22-6-30-14z",
        right: "M94 52v28c0 10-10 16-22 16h-8V66c12 0 22-6 30-14z",
        extra: "M46 66c0-8 6-14 14-14s14 6 14 14v30H46z",
        rim: "M34 42c4-14 14-22 26-22s22 8 26 22",
      };
    case "cylinder":
      return {
        top: "M28 40c0-12 14-20 32-20s32 8 32 20-14 20-32 20-32-8-32-20z",
        left: "M28 40v34c0 12 14 20 32 20V60c-18 0-32-8-32-20z",
        right: "M92 40v34c0 12-14 20-32 20V60c18 0 32-8 32-20z",
        rim: "M38 34c6-8 14-12 22-12s16 4 22 12",
      };
    case "dome":
      return {
        top: "M20 60c0-26 18-42 40-42s40 16 40 42c0 4-3 6-8 6H28c-5 0-8-2-8-6z",
        left: "M20 62v12c0 12 16 22 40 22V66c-16 0-30-6-40-14z",
        right: "M100 62v12c0 12-16 22-40 22V66c16 0 30-6 40-14z",
        rim: "M32 48c8-16 18-24 28-24s20 8 28 24",
      };
    case "bridge":
      return {
        top: "M18 40c0-4 4-8 10-8h64c6 0 10 4 10 8v12c0 4-4 8-10 8H28c-6 0-10-4-10-8z",
        left: "M18 54h20v30c0 6-4 10-10 10s-10-4-10-10V54zM82 54h20v30c0 6-4 10-10 10s-10-4-10-10V54z",
        right: "M38 54h44v14H38z",
        extra: "M44 68c0 12 7 20 16 20s16-8 16-20",
        rim: "M26 40h68",
      };
    case "step":
      return {
        top: "M18 64c0-4 3-8 8-8h28V40c0-4 3-8 8-8h32c5 0 8 4 8 8v24c0 4-3 8-8 8H26c-5 0-8-4-8-8z",
        left: "M18 68v16c0 6 4 10 10 10h26V68H18zM54 44v20h48V44c0-4-3-6-8-6H62c-5 0-8 2-8 6z",
        right: "M54 68h48v16c0 6-4 10-10 10H54V68z",
        rim: "M26 58h22M62 38h32",
      };
    case "prism":
      return {
        top: "M60 14c4 0 34 18 40 24 3 3 2 7-2 10L64 62c-3 2-5 2-8 0L22 48c-4-3-5-7-2-10C26 32 56 14 60 14z",
        left: "M20 46v30c0 4 2 7 6 9l30 16V64L26 48c-4-2-6-2-6-2z",
        right: "M100 46v30c0 4-2 7-6 9L64 101V64l30-16c4-2 6-2 6-2z",
        rim: "M30 40 60 20l30 20",
      };
    case "capsule":
      return {
        top: "M32 44c0-14 12-24 28-24s28 10 28 24c0 6-4 10-10 10H42c-6 0-10-4-10-10z",
        left: "M32 50v26c0 12 12 22 28 22V50H32z",
        right: "M88 50v26c0 12-12 22-28 22V50h28z",
        rim: "M40 38c6-10 12-14 20-14s14 4 20 14",
      };
    case "l-block":
      return {
        top: "M20 34c0-4 3-8 8-8h28c5 0 8 4 8 8v22h28c5 0 8 4 8 8v8c0 4-3 8-8 8H28c-5 0-8-4-8-8V34z",
        left: "M20 56v28c0 6 4 10 10 10h26V56H20z",
        right: "M56 64h44v20c0 6-4 10-10 10H56V64z",
        rim: "M28 32h24M64 62h28",
      };
    case "wedge":
      return {
        top: "M22 74 58 22c3-4 8-4 12 0l30 24c4 3 3 8-2 11L64 78c-3 2-6 2-9 0L24 80c-4-2-5-4-2-6z",
        left: "M20 76v12c0 4 2 7 6 9l32 14V80L26 70c-4-1-6 2-6 6z",
        right: "M100 50v36c0 4-2 7-6 9L62 108V80l32-22c4-2 6-4 6-8z",
        rim: "M30 70 60 28l28 22",
      };
    case "monolith":
      return {
        top: "M38 16c0-3 3-6 8-6h28c5 0 8 3 10 6l8 12c2 3 0 6-4 6H32c-4 0-6-3-4-6z",
        left: "M28 34h32v62c0 4-3 6-8 6h-16c-5 0-8-2-8-6V34z",
        right: "M60 34h32v62c0 4-3 6-8 6H68c-5 0-8-2-8-6V34z",
        rim: "M44 16h32",
      };
    case "double-block":
      return {
        top: "M16 42c0-4 3-8 8-8h28c5 0 8 4 8 8v8c0 4-3 8-8 8H24c-5 0-8-4-8-8zM64 34c0-4 3-8 8-8h28c5 0 8 4 8 8v8c0 4-3 8-8 8H72c-5 0-8-4-8-8z",
        left: "M16 54h40v32c0 5-3 8-8 8H24c-5 0-8-3-8-8V54zM64 46h40v40c0 5-3 8-8 8H72c-5 0-8-3-8-8V46z",
        right: "M56 42h8v52h-8zM104 34h8v60h-8z",
        rim: "M22 40h28M70 32h28",
      };
    case "cube":
    default:
      return {
        top: "M60 16c12 0 36 14 44 22 4 4 4 9-1 13-11 9-31 20-43 22-12-2-32-13-43-22-5-4-5-9-1-13 8-8 32-22 44-22z",
        left: "M18 48c0 5 2 9 7 13 11 9 25 17 35 20v27c-13-3-30-13-40-23-5-5-7-10-7-16V48z",
        right: "M102 48c0 5-2 9-7 13-11 9-25 17-35 20v27c13-3 30-13 40-23 5-5 7-10 7-16V48z",
        rim: "M30 40c9-10 22-18 30-18s21 8 30 18",
      };
  }
}

export function BlockShape3D({
  shape,
  color,
  size = 48,
  building = false,
  shadow = true,
}: {
  shape: string;
  color: string;
  size?: number;
  building?: boolean;
  shadow?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const paths = shapePaths(shape);
  const topHi = shadeHex(color, 52);
  const top = shadeHex(color, 24);
  const left = shadeHex(color, -4);
  const leftDeep = shadeHex(color, -24);
  const rightDeep = shadeHex(color, -48);
  const cut = shadeHex(color, -36);
  const rim = shadeHex(color, 68);

  return (
    <svg
      className={`block-shape${building ? " building" : ""}`}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${uid}-top`} cx="32%" cy="26%" r="74%">
          <stop offset="0%" stopColor={topHi} />
          <stop offset="38%" stopColor={top} />
          <stop offset="100%" stopColor={shadeHex(color, 4)} />
        </radialGradient>
        <linearGradient id={`${uid}-left`} x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor={shadeHex(color, 8)} />
          <stop offset="45%" stopColor={left} />
          <stop offset="100%" stopColor={leftDeep} />
        </linearGradient>
        <linearGradient id={`${uid}-right`} x1="0.1" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor={shadeHex(color, -16)} />
          <stop offset="100%" stopColor={rightDeep} />
        </linearGradient>
        <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fffaf2" stopOpacity="0.9" />
          <stop offset="50%" stopColor={rim} stopOpacity="0.45" />
          <stop offset="100%" stopColor={rim} stopOpacity="0" />
        </linearGradient>
        <filter id={`${uid}-soft`} x="-24%" y="-24%" width="148%" height="148%">
          <feDropShadow dx="0" dy="1.4" stdDeviation="1.2" floodColor="#3a2a1c" floodOpacity="0.18" />
        </filter>
      </defs>
      {shadow ? <ellipse cx="60" cy="110" rx="36" ry="7" fill="rgba(92, 64, 38, 0.18)" /> : null}
      <g filter={`url(#${uid}-soft)`}>
        <path d={paths.left} fill={`url(#${uid}-left)`} />
        <path d={paths.right} fill={`url(#${uid}-right)`} />
        <path d={paths.top} fill={`url(#${uid}-top)`} />
        {paths.extra ? (
          <path
            d={paths.extra}
            fill={shape === "arch" || shape === "bridge" ? cut : rightDeep}
            opacity={shape === "bridge" ? 0.92 : 1}
          />
        ) : null}
        {paths.rim ? (
          <path d={paths.rim} fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="2.6" strokeLinecap="round" />
        ) : null}
        <path d={paths.top} fill="none" stroke="rgba(255,250,242,0.34)" strokeWidth="1.3" />
      </g>
    </svg>
  );
}
