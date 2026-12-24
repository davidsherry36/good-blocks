"use client";

import { useId } from "react";
import { resolveShape, shadeHex, type BlockShape } from "@/lib/shapes";

type Form = {
  face: string;
  wall: string;
  grooves: string[];
  sheen: { cx: number; cy: number; rx: number; ry: number };
};

function formFor(shape: BlockShape): Form {
  switch (shape) {
    case "embrace":
      return {
        face: "M18 100V48c0-22 16-36 42-36s42 14 42 36v52c0 6-5 10-11 10H29c-6 0-11-4-11-10z",
        wall: "M18 104V52c0-22 16-36 42-36s42 14 42 36v52c0 6-5 10-11 10H29c-6 0-11-4-11-10z",
        grooves: [
          "M32 94V52c0-16 12-28 28-28s28 12 28 28v42",
          "M44 94V56c0-10 7-18 16-18s16 8 16 18v38",
          "M54 94V62c0-5 3-9 6-9s6 4 6 9v32",
        ],
        sheen: { cx: 46, cy: 34, rx: 24, ry: 16 },
      };
    case "arch":
      return {
        face: "M26 104V46c0-26 15-42 34-42s34 16 34 42v58c0 6-5 10-11 10H37c-6 0-11-4-11-10z",
        wall: "M26 108V50c0-26 15-42 34-42s34 16 34 42v58c0 6-5 10-11 10H37c-6 0-11-4-11-10z",
        grooves: ["M40 96V54c0-14 8-24 20-24s20 10 20 24v42", "M50 96V58c0-8 4-14 10-14s10 6 10 14v38"],
        sheen: { cx: 48, cy: 36, rx: 22, ry: 18 },
      };
    case "dome":
      return {
        face: "M16 92c0-34 18-62 44-62s44 28 44 62c0 6-5 10-12 10H28c-7 0-12-4-12-10z",
        wall: "M16 98c0-34 18-62 44-62s44 28 44 62c0 6-5 10-12 10H28c-7 0-12-4-12-10z",
        grooves: ["M30 86c4-24 16-40 30-40s26 16 30 40", "M42 86c2-14 8-24 18-24s16 10 18 24"],
        sheen: { cx: 46, cy: 42, rx: 24, ry: 16 },
      };
    case "steps":
      return {
        face: "M16 104V78c0-5 4-9 9-9h18V50c0-5 4-9 9-9h18V24c0-5 4-9 9-9h24c6 0 11 5 11 11v78c0 6-5 10-11 10H27c-6 0-11-4-11-10z",
        wall: "M16 108V82c0-5 4-9 9-9h18V54c0-5 4-9 9-9h18V28c0-5 4-9 9-9h24c6 0 11 5 11 11v78c0 6-5 10-11 10H27c-6 0-11-4-11-10z",
        grooves: ["M28 70h22", "M52 42h22", "M76 22h22"],
        sheen: { cx: 78, cy: 32, rx: 18, ry: 12 },
      };
    case "pillar":
      return {
        face: "M36 12c0-4 4-8 9-8h30c5 0 9 4 9 8v92c0 6-5 10-11 10H47c-6 0-11-4-11-10V12z",
        wall: "M36 18c0-4 4-8 9-8h30c5 0 9 4 9 8v92c0 6-5 10-11 10H47c-6 0-11-4-11-10V18z",
        grooves: ["M48 28v68", "M72 28v68"],
        sheen: { cx: 52, cy: 28, rx: 14, ry: 16 },
      };
    case "slab":
      return {
        face: "M10 42c0-6 5-11 12-11h76c7 0 12 5 12 11v36c0 6-5 11-12 11H22c-7 0-12-5-12-11V42z",
        wall: "M10 48c0-6 5-11 12-11h76c7 0 12 5 12 11v36c0 6-5 11-12 11H22c-7 0-12-5-12-11V48z",
        grooves: ["M24 60h72", "M24 72h72"],
        sheen: { cx: 40, cy: 50, rx: 28, ry: 12 },
      };
    case "pair":
      return {
        face: "M10 28c0-6 5-11 11-11h28c6 0 11 5 11 11v64c0 6-5 11-11 11H21c-6 0-11-5-11-11V28zM60 22c0-6 5-11 11-11h28c6 0 11 5 11 11v70c0 6-5 11-11 11H71c-6 0-11-5-11-11V22z",
        wall: "M10 34c0-6 5-11 11-11h28c6 0 11 5 11 11v64c0 6-5 11-11 11H21c-6 0-11-5-11-11V34zM60 28c0-6 5-11 11-11h28c6 0 11 5 11 11v70c0 6-5 11-11 11H71c-6 0-11-5-11-11V28z",
        grooves: ["M22 48h26", "M72 44h26"],
        sheen: { cx: 32, cy: 36, rx: 16, ry: 12 },
      };
    case "quarter":
      return {
        face: "M18 104V52c0-22 16-38 38-38h8c28 0 42 16 42 40v50c0 6-5 10-11 10H29c-6 0-11-4-11-10z",
        wall: "M18 108V56c0-22 16-38 38-38h8c28 0 42 16 42 40v50c0 6-5 10-11 10H29c-6 0-11-4-11-10z",
        grooves: ["M30 96c2-30 18-50 44-54", "M30 96c10-20 26-32 46-36"],
        sheen: { cx: 70, cy: 36, rx: 20, ry: 14 },
      };
    case "cylinder":
      return {
        face: "M34 28c0-12 12-20 26-20s26 8 26 20v64c0 12-12 20-26 20s-26-8-26-20V28z",
        wall: "M34 34c0-12 12-20 26-20s26 8 26 20v64c0 12-12 20-26 20s-26-8-26-20V34z",
        grooves: ["M42 40c6 6 30 6 36 0", "M42 78c6 6 30 6 36 0"],
        sheen: { cx: 50, cy: 28, rx: 16, ry: 12 },
      };
    case "wedge":
      return {
        face: "M18 100 54 18c3-6 10-6 13 0l35 82c3 6-2 12-9 12H27c-7 0-12-6-9-12z",
        wall: "M18 104 54 22c3-6 10-6 13 0l35 82c3 6-2 12-9 12H27c-7 0-12-6-9-12z",
        grooves: ["M36 86 60 36", "M48 92 68 48"],
        sheen: { cx: 56, cy: 40, rx: 16, ry: 14 },
      };
    case "l-block":
      return {
        face: "M16 22c0-6 5-11 11-11h28c6 0 11 5 11 11v36h32c6 0 11 5 11 11v26c0 6-5 11-11 11H27c-6 0-11-5-11-11V22z",
        wall: "M16 28c0-6 5-11 11-11h28c6 0 11 5 11 11v36h32c6 0 11 5 11 11v26c0 6-5 11-11 11H27c-6 0-11-5-11-11V28z",
        grooves: ["M28 40h26", "M28 78h70"],
        sheen: { cx: 40, cy: 30, rx: 16, ry: 12 },
      };
    case "capsule":
      return {
        face: "M28 36c0-14 12-24 32-24s32 10 32 24v28c0 14-12 24-32 24s-32-10-32-24V36z",
        wall: "M28 42c0-14 12-24 32-24s32 10 32 24v28c0 14-12 24-32 24s-32-10-32-24V42z",
        grooves: ["M40 52c12-8 28 8 40 0", "M40 68c12-8 28 8 40 0"],
        sheen: { cx: 46, cy: 40, rx: 22, ry: 12 },
      };
    case "cube":
    default:
      return {
        face: "M16 20c0-8 7-14 16-14h56c9 0 16 6 16 14v72c0 8-7 14-16 14H32c-9 0-16-6-16-14V20z",
        wall: "M16 26c0-8 7-14 16-14h56c9 0 16 6 16 14v72c0 8-7 14-16 14H32c-9 0-16-6-16-14V26z",
        grooves: [
          "M74 94c-6-18-16-34-34-50",
          "M86 80c-16-12-32-22-52-30",
          "M92 64c-18-6-36-12-56-14",
          "M66 96c6-20 8-38 4-58",
        ],
        sheen: { cx: 44, cy: 34, rx: 28, ry: 20 },
      };
  }
}

function Groove({ d, color }: { d: string; color: string }) {
  return (
    <g>
      <path
        d={d}
        fill="none"
        stroke={shadeHex(color, -52)}
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.42"
        transform="translate(-1.6 -1.7)"
      />
      <path
        d={d}
        fill="none"
        stroke={shadeHex(color, -28)}
        strokeWidth="7.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.78"
      />
      <path
        d={d}
        fill="none"
        stroke="rgba(255,248,236,0.88)"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(1.7 1.8)"
      />
    </g>
  );
}

export function BlockShape3D({
  shape,
  color,
  size = 48,
  width,
  height,
  building = false,
  shadow = true,
}: {
  shape: string;
  color: string;
  size?: number;
  width?: number;
  height?: number;
  building?: boolean;
  shadow?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const form = formFor(resolveShape(shape));
  const glaze = color || "#9FDCD5";
  const hi = shadeHex(glaze, 58);
  const mid = shadeHex(glaze, 16);
  const deep = shadeHex(glaze, -34);
  const wall = shadeHex(glaze, -46);
  const lip = shadeHex(glaze, -28);
  const w = width ?? size;
  const h = height ?? size;

  return (
    <svg
      className={`block-shape${building ? " building" : ""}`}
      width={w}
      height={h}
      viewBox="0 0 124 128"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${uid}-glaze`} cx="28%" cy="20%" r="82%">
          <stop offset="0%" stopColor={hi} />
          <stop offset="28%" stopColor={mid} />
          <stop offset="68%" stopColor={glaze} />
          <stop offset="100%" stopColor={deep} />
        </radialGradient>
        <radialGradient id={`${uid}-sheen`} cx="28%" cy="18%" r="46%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.82" />
          <stop offset="48%" stopColor="#fff8ee" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-bevel`} x1="0.08" y1="0.04" x2="0.96" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
          <stop offset="42%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor={shadeHex(glaze, -56)} stopOpacity="0.42" />
        </linearGradient>
        <linearGradient id={`${uid}-lip`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor={lip} />
          <stop offset="100%" stopColor={wall} />
        </linearGradient>
        <clipPath id={`${uid}-clip`}>
          <path d={form.face} />
        </clipPath>
        <filter id={`${uid}-cast`} x="-40%" y="-30%" width="190%" height="190%">
          <feDropShadow dx="3.2" dy="6.4" stdDeviation="3.4" floodColor="#7a5430" floodOpacity={shadow ? 0.3 : 0.22} />
        </filter>
      </defs>
      <ellipse cx="68" cy="118" rx="40" ry="7.5" fill="rgba(122, 84, 48, 0.16)" />
      <ellipse cx="62" cy="114" rx="30" ry="4.6" fill="rgba(58, 38, 22, 0.28)" />
      <g filter={`url(#${uid}-cast)`}>
        <g transform="translate(2.6 7.4)">
          <path d={form.face} fill={`url(#${uid}-lip)`} />
        </g>
        <path d={form.face} fill={`url(#${uid}-glaze)`} />
        <g clipPath={`url(#${uid}-clip)`}>
          <ellipse
            cx={form.sheen.cx}
            cy={form.sheen.cy}
            rx={form.sheen.rx}
            ry={form.sheen.ry}
            fill={`url(#${uid}-sheen)`}
          />
          <path d={form.face} fill={`url(#${uid}-bevel)`} />
          {form.grooves.map((d) => (
            <Groove key={d} d={d} color={glaze} />
          ))}
        </g>
        <path d={form.face} fill="none" stroke="rgba(255,250,242,0.55)" strokeWidth="1.8" />
      </g>
    </svg>
  );
}

export function CeramicPearl({ size = 14 }: { size?: number }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg className="ceramic-pearl" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-pearl`} cx="34%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fff8ea" />
          <stop offset="55%" stopColor="#f3d7b0" />
          <stop offset="100%" stopColor="#d7b184" />
        </radialGradient>
      </defs>
      <ellipse cx="12" cy="20.5" rx="6.5" ry="2" fill="rgba(120, 82, 46, 0.16)" />
      <circle cx="12" cy="11.5" r="8.2" fill={`url(#${uid}-pearl)`} />
      <circle cx="9.2" cy="8.6" r="2.4" fill="rgba(255,255,255,0.7)" />
    </svg>
  );
}
