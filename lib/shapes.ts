export const BLOCK_SHAPES = [
  "cube",
  "arch",
  "dome",
  "steps",
  "pillar",
  "slab",
  "pair",
  "quarter",
  "cylinder",
  "wedge",
  "l-block",
  "capsule",
  "embrace",
] as const;

export type BlockShape = (typeof BLOCK_SHAPES)[number];

const LEGACY_SHAPES: Record<string, BlockShape> = {
  cube: "cube",
  arch: "arch",
  cylinder: "cylinder",
  dome: "dome",
  bridge: "slab",
  step: "steps",
  prism: "wedge",
  capsule: "capsule",
  "l-block": "l-block",
  wedge: "wedge",
  monolith: "pillar",
  "double-block": "pair",
  fan: "cube",
  waves: "capsule",
  rings: "cylinder",
  sunburst: "quarter",
  "twin-arcs": "pair",
  diagonal: "wedge",
  pebble: "dome",
  steps: "steps",
  petal: "pillar",
  horizon: "slab",
  spiral: "l-block",
  embrace: "embrace",
  pillar: "pillar",
  slab: "slab",
  pair: "pair",
  quarter: "quarter",
};

export const MINERAL_COLORS = [
  { id: "sky-aqua", hex: "#9FDCD5" },
  { id: "coral-peach", hex: "#FC9F7E" },
  { id: "mint-sage", hex: "#7FD3B9" },
  { id: "lavender", hex: "#C1B1D8" },
  { id: "buttercream", hex: "#E8C98A" },
  { id: "rose-blush", hex: "#E8B0B4" },
  { id: "periwinkle", hex: "#A8B4D8" },
  { id: "terracotta", hex: "#D4896E" },
  { id: "celadon", hex: "#B7D4C4" },
  { id: "sand", hex: "#E4D2B0" },
] as const;

export function isCurrentShape(value: string | null | undefined): value is BlockShape {
  return Boolean(value && (BLOCK_SHAPES as readonly string[]).includes(value));
}

export function isBlockShape(value: string | null | undefined): boolean {
  return Boolean(value && (isCurrentShape(value) || value in LEGACY_SHAPES));
}

export function resolveShape(value: string | null | undefined): BlockShape {
  if (!value) return "cube";
  if (isCurrentShape(value)) return value;
  return LEGACY_SHAPES[value] ?? "cube";
}

export function shapeFootprint(shape: string): { w: number; h: number } {
  switch (resolveShape(shape)) {
    case "slab":
    case "capsule":
      return { w: 1.7, h: 0.78 };
    case "pillar":
    case "arch":
      return { w: 0.86, h: 1.28 };
    case "dome":
      return { w: 1.2, h: 0.86 };
    case "cylinder":
      return { w: 0.78, h: 1.12 };
    case "pair":
      return { w: 1.45, h: 0.86 };
    default:
      return { w: 1, h: 1 };
  }
}

export function isMineralColor(value: string | null | undefined): boolean {
  return Boolean(value && /^#[0-9A-Fa-f]{6}$/.test(value));
}

export function shadeHex(hex: string, amount: number): string {
  const raw = hex.replace("#", "");
  const num = Number.parseInt(raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + amount));
  const b = Math.min(255, Math.max(0, (num & 255) + amount));
  return `#${[r, g, b].map((part) => part.toString(16).padStart(2, "0")).join("")}`;
}
