"use client";

import { useId } from "react";
import { StoneMark } from "./StoneMark";

export function BlockShape3D({
  shape,
  size = 48,
  width,
  building = false,
}: {
  shape: string;
  color?: string;
  size?: number;
  width?: number;
  height?: number;
  building?: boolean;
  shadow?: boolean;
}) {
  return <StoneMark stone={shape} size={size} width={width ?? size} building={building} />;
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
