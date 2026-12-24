export const BLOCK_SHAPES = [
  "cube",
  "arch",
  "cylinder",
  "dome",
  "bridge",
  "step",
  "prism",
  "capsule",
  "l-block",
  "wedge",
  "monolith",
  "double-block",
] as const;

export type BlockShape = (typeof BLOCK_SHAPES)[number];

export const MINERAL_COLORS = [
  { id: "terracotta", hex: "#C4785A" },
  { id: "sage", hex: "#7EBEA4" },
  { id: "slate", hex: "#7EB8D4" },
  { id: "ochre", hex: "#D4A054" },
  { id: "clay", hex: "#C9896A" },
  { id: "forest", hex: "#5E8F72" },
  { id: "plum", hex: "#9A86B8" },
  { id: "sand", hex: "#D8C4A0" },
  { id: "coral", hex: "#E8A090" },
  { id: "espresso", hex: "#6B5344" },
  { id: "teal", hex: "#6AA8A4" },
  { id: "charcoal", hex: "#5C564E" },
] as const;

export function isBlockShape(value: string | null | undefined): value is BlockShape {
  return Boolean(value && (BLOCK_SHAPES as readonly string[]).includes(value));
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
