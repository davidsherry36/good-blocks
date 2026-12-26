import stonesJson from "./stones.json";
import type { CategoryId } from "./types";

export type StoneFinish = "polished" | "earth";

export type StoneArt = {
  asset: string;
  material: string;
  width: number;
  height: number;
  sourceWidth: number;
  sourceHeight: number;
  top: number[];
  base: number[];
};

export type StoneDesign = {
  id: string;
  label: string;
  theme: string;
  glyph: string;
  earth: StoneArt;
  polished: StoneArt;
};

export const STONE_DESIGNS = stonesJson as StoneDesign[];
export const STONE_IDS = STONE_DESIGNS.map((stone) => stone.id);
const STONE_BY_ID = Object.fromEntries(STONE_DESIGNS.map((stone) => [stone.id, stone])) as Record<string, StoneDesign>;

const SLUG_STONE: Record<string, string> = {
  read: "read",
  "call-friend": "friend",
  parents: "call",
  "creative-project": "make",
  sauna: "unwind",
  workout: "lift",
  walk: "walk",
  healthy: "cook",
  invest: "plan",
  content: "photo",
  smoothie: "water",
  guitar: "music",
  unplug: "breathe",
  "text-friend": "letter",
  "whatsapp-add": "friend",
  "whatsapp-post": "letter",
  donate: "kindness",
  date: "friend",
  "with-baby": "family",
  "ticktick-task": "focus",
  "one-off": "focus",
};

const LEGACY_SHAPE: Record<string, string> = {
  arch: "read",
  capsule: "friend",
  pair: "call",
  "double-block": "call",
  wedge: "make",
  prism: "make",
  dome: "unwind",
  cube: "lift",
  steps: "walk",
  step: "walk",
  cylinder: "cook",
  pillar: "plan",
  monolith: "plan",
  quarter: "photo",
  slab: "music",
  bridge: "music",
  "l-block": "breathe",
  embrace: "family",
};

const CRAFT_RULES: { id: string; words: string[] }[] = [
  { id: "swim", words: ["cold plunge", "plunge", "swim", "ice bath"] },
  { id: "journal", words: ["journal", "journaling", "diary"] },
  { id: "meditate", words: ["meditate", "meditation"] },
  { id: "breathe", words: ["breathe", "breath", "unplug"] },
  { id: "sleep", words: ["sleep", "nap"] },
  { id: "read", words: ["read", "book"] },
  { id: "walk", words: ["walk"] },
  { id: "run", words: ["run", "jog"] },
  { id: "hike", words: ["hike"] },
  { id: "cycle", words: ["bike", "cycle", "ride"] },
  { id: "lift", words: ["workout", "lift", "gym", "mobility", "stretch"] },
  { id: "cook", words: ["cook", "meal", "healthy", "dinner"] },
  { id: "water", words: ["water", "smoothie", "hydrate"] },
  { id: "tea", words: ["tea"] },
  { id: "music", words: ["guitar", "music", "piano"] },
  { id: "call", words: ["call mom", "call dad", "parents", "mom", "dad"] },
  { id: "friend", words: ["friend", "date"] },
  { id: "family", words: ["baby", "family", "penny"] },
  { id: "letter", words: ["text", "note", "letter", "email"] },
  { id: "photo", words: ["photo", "content"] },
  { id: "draw", words: ["sketch", "draw"] },
  { id: "make", words: ["make", "create", "project"] },
  { id: "study", words: ["study"] },
  { id: "language", words: ["language"] },
  { id: "garden", words: ["garden", "plant"] },
  { id: "tidy", words: ["tidy", "clean"] },
  { id: "kindness", words: ["help", "kind", "donate"] },
  { id: "plan", words: ["plan", "invest"] },
  { id: "focus", words: ["focus", "work"] },
  { id: "unwind", words: ["sauna", "unwind", "rest"] },
];

export function isStoneId(value: string | null | undefined): boolean {
  return Boolean(value && STONE_BY_ID[value]);
}

export function stoneById(id: string): StoneDesign {
  return STONE_BY_ID[id] ?? STONE_BY_ID.focus!;
}

export function stoneArt(id: string, finish: StoneFinish): StoneArt {
  const stone = stoneById(id);
  return finish === "earth" ? stone.earth : stone.polished;
}

export function stoneSrc(id: string, finish: StoneFinish): string {
  return `/stones/${finish}/gb_${finish}_${stoneById(id).id}.webp`;
}

export function craftStone(text: string): { id: string; category: CategoryId; theme: string } {
  const n = text.toLowerCase();
  const hit = CRAFT_RULES.find((rule) => rule.words.some((word) => n.includes(word)));
  const id = hit?.id ?? "make";
  const theme = stoneById(id).theme;
  const category: CategoryId =
    theme === "Move" || theme === "Rest" ? "body" : theme === "Connect" ? "people" : theme === "Focus" && id === "plan" ? "wealth" : "craft";
  return { id, category, theme };
}

export function resolveStoneId(shape?: string | null, slug?: string | null, name?: string | null): string {
  if (isStoneId(shape)) return shape!;
  if (slug && SLUG_STONE[slug]) return SLUG_STONE[slug]!;
  if (shape && LEGACY_SHAPE[shape]) return LEGACY_SHAPE[shape]!;
  if (name) return craftStone(name).id;
  return "focus";
}

export function stoneCategory(id: string): CategoryId {
  return craftStone(stoneById(id).label).category;
}
