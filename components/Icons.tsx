import type { ReactNode } from "react";

type IconProps = { size?: number; className?: string };

function Svg({ size = 22, className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const PATHS: Record<string, ReactNode> = {
  workout: (
    <>
      <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" />
    </>
  ),
  sauna: (
    <>
      <path d="M8 3c-1 1.5 1 2.5 0 4M12 3c-1 1.5 1 2.5 0 4M16 3c-1 1.5 1 2.5 0 4M4 20h16M6 11h12v6H6zM8 17v3M16 17v3" />
    </>
  ),
  walk: (
    <>
      <circle cx="13" cy="4.5" r="2" />
      <path d="M12 8.5 9.5 13l3 2.5 1 5M12 8.5l3 3 3 .5M10.5 11 7 12.5M12.5 15.5 9 20.5" />
    </>
  ),
  food: (
    <>
      <path d="M12 8c-2-3-7-2.5-7 2 0 4.5 4 9 7 9s7-4.5 7-9c0-4.5-5-5-7-2zM12 8c0-2 1-3.5 3-4" />
    </>
  ),
  smoothie: (
    <>
      <path d="M7 8h10l-1.3 12H8.3zM6 8h12M13 8l3-5" />
    </>
  ),
  unplug: (
    <>
      <rect x="8" y="3" width="8" height="18" rx="2" />
      <path d="M4 20 20 4" />
    </>
  ),
  date: (
    <>
      <rect x="4" y="5.5" width="16" height="15" rx="2.5" />
      <path d="M4 10h16M8 3.5v4M16 3.5v4M12 17.5c-2-1.3-3-2.2-3-3.3a1.5 1.5 0 0 1 3-.6 1.5 1.5 0 0 1 3 .6c0 1.1-1 2-3 3.3z" />
    </>
  ),
  parents: (
    <>
      <circle cx="8" cy="8" r="2.6" />
      <circle cx="16.5" cy="9" r="2.2" />
      <path d="M3.5 19.5c0-3 2-5 4.5-5s4.5 2 4.5 5M13.5 19.5c0-2.4 1.3-4 3-4s3 1.6 3 4" />
    </>
  ),
  call: (
    <>
      <path d="M5 4.5h4l1.5 4-2 1.5a10 10 0 0 0 5.5 5.5l1.5-2 4 1.5v4a1.5 1.5 0 0 1-1.6 1.5A15.5 15.5 0 0 1 3.5 6.1 1.5 1.5 0 0 1 5 4.5z" />
    </>
  ),
  text: (
    <>
      <path d="M4 5.5h16v11H9l-5 4z" />
    </>
  ),
  "whatsapp-add": (
    <>
      <circle cx="10" cy="8.5" r="3.2" />
      <path d="M4 20c0-3.3 2.7-6 6-6 1.4 0 2.6.4 3.6 1.2M17.5 14v6M14.5 17h6" />
    </>
  ),
  "whatsapp-post": (
    <>
      <path d="M3.5 5.5h11v8h-6l-3 2.5v-2.5h-2z" />
      <path d="M17.5 8.5h3v8h-1.5V19l-2.5-2.5H11" />
    </>
  ),
  book: (
    <>
      <path d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5V20" />
    </>
  ),
  guitar: (
    <g fill="currentColor" stroke="none">
      <circle cx="8.9" cy="1.65" r="0.5" />
      <circle cx="8.9" cy="2.75" r="0.5" />
      <circle cx="15.1" cy="1.65" r="0.5" />
      <circle cx="15.1" cy="2.75" r="0.5" />
      <rect x="10.5" y="1.05" width="3" height="2.4" rx="0.35" />
      <rect x="11.32" y="3.25" width="1.36" height="5.15" rx="0.18" />
      <path
        fillRule="evenodd"
        d="M12 8.25c-1.75 0-2.9.85-2.9 2.05 0 .75.4 1.35 1.05 1.7-1.4.48-2.6 1.55-2.6 3.15 0 1.95 2 3.35 4.45 3.35s4.45-1.4 4.45-3.35c0-1.6-1.2-2.67-2.6-3.15.65-.35 1.05-.95 1.05-1.7 0-1.2-1.15-2.05-2.9-2.05zm0 2.25a.95.95 0 1 1 0 1.9.95.95 0 0 1 0-1.9z"
      />
      <rect x="10.9" y="15.85" width="2.2" height="0.5" rx="0.18" />
    </g>
  ),
  content: (
    <>
      <path d="M4 20l1-4L16 5l3 3L8 19zM13.5 7.5l3 3M4 20l4-1" />
    </>
  ),
  project: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8 12.5l2.8 2.8L16.5 9.5" />
    </>
  ),
  invest: (
    <>
      <path d="M4 19h16M5 15l4.5-4.5 3.5 3L19.5 7M15.5 7h4v4" />
    </>
  ),
  donate: (
    <>
      <path d="M12 8.5c-1.5-3-6-2.5-6 1 0 3 6 7 6 7s6-4 6-7c0-3.5-4.5-4-6-1zM3 19.5c2 1 4 1.5 6 1l3-1.5" />
    </>
  ),
  custom: (
    <>
      <circle cx="12" cy="12" r="7.5" />
      <path d="M12 8.5v7M8.5 12h7" />
    </>
  ),
};

export function ActivityIcon({ name, size = 22, className }: IconProps & { name: string }) {
  return (
    <Svg size={size} className={className}>
      {PATHS[name] ?? PATHS.custom}
    </Svg>
  );
}

export function GearIcon({ size = 18 }: IconProps) {
  return (
    <Svg size={size}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </Svg>
  );
}

export function HomeIcon({ size = 24 }: IconProps) {
  return (
    <Svg size={size}>
      <path d="M4 11 12 4l8 7v8.5a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z" />
    </Svg>
  );
}

export function LogIcon({ size = 24 }: IconProps) {
  return (
    <Svg size={size}>
      <rect x="4" y="5" width="16" height="15" rx="2.5" />
      <path d="M4 9.5h16M8 3v4M16 3v4M8 13.5h5M8 16.5h8" />
    </Svg>
  );
}

export function ReportsIcon({ size = 24 }: IconProps) {
  return (
    <Svg size={size}>
      <path d="M5 20V11M10 20V5M15 20v-7M20 20V8" />
    </Svg>
  );
}

export function MenuIcon({ size = 24 }: IconProps) {
  return (
    <Svg size={size}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </Svg>
  );
}

export function PlayIcon({ size = 10 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 10 10" aria-hidden="true">
      <path d="M2 1.2v7.6L8.6 5z" fill="currentColor" />
    </svg>
  );
}

export function PauseIcon({ size = 13, color = "currentColor" }: IconProps & { color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
      <rect x="2" y="1" width="3" height="10" rx="1" fill={color} />
      <rect x="7" y="1" width="3" height="10" rx="1" fill={color} />
    </svg>
  );
}

export function StopIcon({ size = 12, color = "currentColor" }: IconProps & { color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
      <rect x="1.5" y="1.5" width="9" height="9" rx="1.8" fill={color} />
    </svg>
  );
}

export function PlusIcon({ size = 20 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      <path d="M10 3.5v13M3.5 10h13" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function CloseIcon({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      <path d="M4 4l12 12M16 4 4 16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function MicIcon({ size = 18 }: IconProps) {
  return (
    <Svg size={size}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6" />
    </Svg>
  );
}

export function PencilIcon({ size = 15 }: IconProps) {
  return (
    <Svg size={size}>
      <path d="M4 20l1-4L16 5l3 3L8 19z" />
    </Svg>
  );
}

export function ClockIcon({ size = 15 }: IconProps) {
  return (
    <Svg size={size}>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l2.5 1.5M9.5 2.5h5" />
    </Svg>
  );
}

export function ChevronIcon({ dir, size = 14 }: IconProps & { dir: "left" | "right" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      <path
        d={dir === "left" ? "M12.5 4 6.5 10l6 6" : "M7.5 4l6 6-6 6"}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ExportIcon({ size = 18 }: IconProps) {
  return (
    <Svg size={size}>
      <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13" />
    </Svg>
  );
}
