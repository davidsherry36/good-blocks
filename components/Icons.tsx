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
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function Fill({ d }: { d: string }) {
  return <path d={d} fill="currentColor" opacity="0.18" stroke="none" />;
}

const PATHS: Record<string, ReactNode> = {
  workout: (
    <>
      <Fill d="M5.2 8.2h2.2v7.6H5.2zM16.6 8.2h2.2v7.6h-2.2z" />
      <path d="M7.4 7v10M16.6 7v10M4.2 9.2v5.6M19.8 9.2v5.6M7.4 12h9.2" />
    </>
  ),
  sauna: (
    <>
      <Fill d="M6.2 11.2h11.6v6.2H6.2z" />
      <path d="M8.2 4.2c-.8 1.2.8 2 .1 3.2M12 4.2c-.8 1.2.8 2 .1 3.2M15.8 4.2c-.8 1.2.8 2 .1 3.2" />
      <path d="M5 19.6h14M6.2 11.2h11.6v6.2H6.2zM8.4 17.4v2.2M15.6 17.4v2.2" />
    </>
  ),
  walk: (
    <>
      <Fill d="M12.8 3.2a2 2 0 1 1 0 4 2 2 0 0 1 0-4z" />
      <circle cx="13.2" cy="5.1" r="1.8" />
      <path d="M12.2 8.6 9.8 13l2.8 2.2.8 4.6M12.2 8.6l2.8 2.6 2.6.4M10.6 11.2 7.4 12.6M12.4 15.4 9.2 20" />
    </>
  ),
  food: (
    <>
      <Fill d="M12 8.2c-2.2-2.6-6.6-2.1-6.6 2.1 0 4.1 3.6 8.2 6.6 8.2s6.6-4.1 6.6-8.2c0-4.2-4.4-4.7-6.6-2.1z" />
      <path d="M12 8.4c-2-2.6-6.4-2.2-6.4 2 0 4.1 3.6 8.2 6.4 8.2s6.4-4.1 6.4-8.2c0-4.2-4.4-4.6-6.4-2z" />
      <path d="M12 8.4c.1-1.8 1.1-3.2 2.8-3.8" />
    </>
  ),
  smoothie: (
    <>
      <Fill d="M7.4 8.4h9.2l-1.2 11H8.6z" />
      <path d="M7.2 8.2h9.6l-1.3 11.2H8.5zM6.2 8.2h11.6M13.2 8.2 16 3.6" />
    </>
  ),
  unplug: (
    <>
      <Fill d="M8.2 3.6h7.6v16.8H8.2z" />
      <rect x="8.2" y="3.4" width="7.6" height="17.2" rx="2" />
      <path d="M4.4 19.6 19.6 4.4" />
    </>
  ),
  date: (
    <>
      <Fill d="M4.4 6.2h15.2v13.2H4.4z" />
      <rect x="4.2" y="5.8" width="15.6" height="14.2" rx="2.4" />
      <path d="M4.2 10.2h15.6M8.2 3.8v3.6M15.8 3.8v3.6" />
      <path d="M12 17.2c-1.8-1.2-2.8-2-2.8-3.1a1.4 1.4 0 0 1 2.8-.5 1.4 1.4 0 0 1 2.8.5c0 1.1-1 1.9-2.8 3.1z" />
    </>
  ),
  parents: (
    <>
      <Fill d="M8 5.6a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM16.4 6.6a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2z" />
      <circle cx="8" cy="8.1" r="2.4" />
      <circle cx="16.4" cy="8.8" r="2" />
      <path d="M3.6 19.4c0-2.9 1.9-4.8 4.4-4.8s4.4 1.9 4.4 4.8M13.4 19.4c0-2.3 1.3-3.8 3-3.8s3 1.5 3 3.8" />
    </>
  ),
  call: (
    <>
      <Fill d="M5.2 4.8h3.6l1.4 3.6-1.8 1.4a9.4 9.4 0 0 0 5.2 5.2l1.4-1.8 3.6 1.4v3.6a1.4 1.4 0 0 1-1.5 1.4A14.6 14.6 0 0 1 3.8 6.3 1.4 1.4 0 0 1 5.2 4.8z" />
      <path d="M5.2 4.8h3.6l1.4 3.6-1.8 1.4a9.4 9.4 0 0 0 5.2 5.2l1.4-1.8 3.6 1.4v3.6a1.4 1.4 0 0 1-1.5 1.4A14.6 14.6 0 0 1 3.8 6.3 1.4 1.4 0 0 1 5.2 4.8z" />
    </>
  ),
  text: (
    <>
      <Fill d="M4.2 5.6h15.6v10.2H9.2L4.2 19.6z" />
      <path d="M4.2 5.6h15.6v10.2H9.2L4.2 19.6z" />
      <path d="M8 9.2h8M8 12.2h5.4" />
    </>
  ),
  "whatsapp-add": (
    <>
      <Fill d="M10 5.4a3.1 3.1 0 1 1 0 6.2 3.1 3.1 0 0 1 0-6.2z" />
      <circle cx="10" cy="8.5" r="3" />
      <path d="M4.2 19.6c0-3.1 2.5-5.6 5.8-5.6 1.3 0 2.5.4 3.4 1.1" />
      <path d="M17.4 13.6v6.2M14.3 16.7h6.2" />
    </>
  ),
  "whatsapp-post": (
    <>
      <Fill d="M3.6 5.6h10.4v7.4H8.2L5.4 15.4V13H3.6z" />
      <path d="M3.6 5.6h10.4v7.4H8.2L5.4 15.4V13H3.6z" />
      <path d="M16.8 8.6h3.6v7.2h-1.4V18.4L16.4 16H11.2" />
    </>
  ),
  book: (
    <>
      <Fill d="M12 6.6C10.1 5.2 7.2 4.8 4 5.2v13.2c3.2-.4 6.1 0 8 1.4 1.9-1.4 4.8-1.8 8-1.4V5.2c-3.2-.4-6.1 0-8 1.4z" />
      <path d="M12 6.6C10.1 5.2 7.2 4.8 4 5.2v13.2c3.2-.4 6.1 0 8 1.4 1.9-1.4 4.8-1.8 8-1.4V5.2c-3.2-.4-6.1 0-8 1.4zM12 6.6V20" />
    </>
  ),
  guitar: (
    <>
      <Fill d="M12 9.1c-1.7 0-2.8.9-2.8 2.1 0 .8.4 1.4 1.1 1.8-1.4.5-2.6 1.6-2.6 3.2 0 1.9 2 3.3 4.3 3.3s4.3-1.4 4.3-3.3c0-1.6-1.2-2.7-2.6-3.2.7-.4 1.1-1 1.1-1.8 0-1.2-1.1-2.1-2.8-2.1z" />
      <path d="M9.4 2.8h5.2v2.4H9.4zM12 5.2v4" />
      <path d="M12 9.1c-1.7 0-2.8.9-2.8 2.1 0 .8.4 1.4 1.1 1.8-1.4.5-2.6 1.6-2.6 3.2 0 1.9 2 3.3 4.3 3.3s4.3-1.4 4.3-3.3c0-1.6-1.2-2.7-2.6-3.2.7-.4 1.1-1 1.1-1.8 0-1.2-1.1-2.1-2.8-2.1z" />
      <circle cx="12" cy="15.1" r="1.2" />
    </>
  ),
  content: (
    <>
      <Fill d="M5.2 19.4 6.4 15 16.2 5.2l2.6 2.6L9 19.4z" />
      <path d="M4.4 19.6 5.5 15.4 16.2 4.8l3 3L8.4 19.6zM13.8 7.2l3 3M4.4 19.6l3.8-.9" />
    </>
  ),
  project: (
    <>
      <Fill d="M4.4 4.4h15.2v15.2H4.4z" />
      <rect x="4.2" y="4.2" width="15.6" height="15.6" rx="3" />
      <path d="M8.2 12.4 11 15.2 16.2 9.4" />
    </>
  ),
  invest: (
    <>
      <Fill d="M4.4 18.6h15.2v1.4H4.4z" />
      <path d="M4.2 19.2h15.6M5.2 15.2 9.6 10.8l3.2 2.8 6.2-6.4" />
      <path d="M15.4 7.2h3.6v3.6" />
    </>
  ),
  donate: (
    <>
      <Fill d="M12 8.6c-1.4-2.7-5.6-2.3-5.6 1 0 2.8 5.6 6.6 5.6 6.6s5.6-3.8 5.6-6.6c0-3.3-4.2-3.7-5.6-1z" />
      <path d="M12 8.6c-1.4-2.7-5.6-2.3-5.6 1 0 2.8 5.6 6.6 5.6 6.6s5.6-3.8 5.6-6.6c0-3.3-4.2-3.7-5.6-1z" />
      <path d="M3.4 19.2c1.8.9 3.7 1.3 5.6.9l2.6-1.3" />
    </>
  ),
  custom: (
    <>
      <Fill d="M12 4.6a7.4 7.4 0 1 1 0 14.8 7.4 7.4 0 0 1 0-14.8z" />
      <circle cx="12" cy="12" r="7.2" />
      <path d="M12 8.6v6.8M8.6 12h6.8" />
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

export function BrandMark({ size = 28, className }: IconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#FAF6EE" />
      <circle cx="22" cy="22" r="12.2" fill="#6BA8D6" />
      <circle cx="42" cy="22" r="12.2" fill="#E08A78" />
      <circle cx="22" cy="42" r="12.2" fill="#E0B84A" />
      <circle cx="42" cy="42" r="12.2" fill="#9B8AD4" />
      <circle cx="18.2" cy="18.4" r="3.1" fill="#ffffff" opacity="0.42" />
      <circle cx="38.2" cy="18.4" r="3.1" fill="#ffffff" opacity="0.42" />
      <circle cx="18.2" cy="38.4" r="3.1" fill="#ffffff" opacity="0.42" />
      <circle cx="38.2" cy="38.4" r="3.1" fill="#ffffff" opacity="0.42" />
    </svg>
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
      <Fill d="M4.4 4.4h6.4v6.4H4.4zM13.2 4.4h6.4v6.4h-6.4zM4.4 13.2h6.4v6.4H4.4zM13.2 13.2h6.4v6.4h-6.4z" />
      <circle cx="8" cy="8" r="3.1" />
      <circle cx="16" cy="8" r="3.1" />
      <circle cx="8" cy="16" r="3.1" />
      <circle cx="16" cy="16" r="3.1" />
    </Svg>
  );
}

export function LogIcon({ size = 24 }: IconProps) {
  return (
    <Svg size={size}>
      <Fill d="M5 4.6h14v15.2H5z" />
      <rect x="4.6" y="4.4" width="14.8" height="15.4" rx="2.4" />
      <path d="M8.2 9.2h7.6M8.2 12.6h7.6M8.2 16h5" />
    </Svg>
  );
}

export function ReportsIcon({ size = 24 }: IconProps) {
  return (
    <Svg size={size}>
      <Fill d="M4.4 13.2h3.2v6.4H4.4zM10.4 8.2h3.2v11.4h-3.2zM16.4 5.2h3.2v14.4h-3.2z" />
      <path d="M6 19.4V13M12 19.4V8M18 19.4V5" />
    </Svg>
  );
}

export function ChipIcon({ size = 24 }: IconProps) {
  return (
    <Svg size={size}>
      <Fill d="M6 15.5c0-3.2 2.4-6.2 6-6.2s6 3 6 6.2-2.4 4.3-6 4.3-6-1.1-6-4.3z" />
      <path d="M8.2 14.8c.5-2.2 2-3.8 3.8-3.8s3.3 1.6 3.8 3.8" />
      <path d="M15.6 6.2 18.8 3M16.8 8.4l3.4-1.2" />
    </Svg>
  );
}

export function MegaIcon({ size = 24 }: IconProps) {
  return (
    <Svg size={size}>
      <Fill d="M5.2 14.2c0-3.4 2.8-6.4 6.8-6.4s6.8 3 6.8 6.4-2.6 5.2-6.8 5.2-6.8-1.8-6.8-5.2z" />
      <path d="M7.2 13.6c.4-2.6 2.4-4.6 4.8-4.6s4.4 2 4.8 4.6" />
      <path d="M4.8 16.8c1.6 1.8 4.2 2.8 7.2 2.8s5.6-1 7.2-2.8" />
    </Svg>
  );
}

export function MenuIcon({ size = 24 }: IconProps) {
  return (
    <Svg size={size}>
      <path d="M5 7.2h14M5 12h14M5 16.8h14" />
      <circle cx="5" cy="7.2" r="0.2" />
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
      <Fill d="M9.2 3.4h5.6v10.2H9.2z" />
      <rect x="9" y="3.2" width="6" height="10.6" rx="3" />
      <path d="M5.6 11.6a6.4 6.4 0 0 0 12.8 0M12 18v2.6M9.2 20.6h5.6" />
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
