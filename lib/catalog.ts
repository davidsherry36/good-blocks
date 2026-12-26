import type { CategoryId } from "./types";

export const CATEGORIES: {
  id: CategoryId;
  name: string;
  short: string;
  color: string;
  tint: string;
  ink: string;
}[] = [
  { id: "body", name: "Body & reset", short: "Body", color: "#9FDCD5", tint: "#D7F1EE", ink: "#2F6A82" },
  { id: "people", name: "People & community", short: "People", color: "#FC9F7E", tint: "#F8D8CC", ink: "#A84E42" },
  { id: "craft", name: "Craft & mind", short: "Craft", color: "#7FD3B9", tint: "#D5F0E6", ink: "#2C6B52" },
  { id: "wealth", name: "Wealth & generosity", short: "Wealth", color: "#C1B1D8", tint: "#E8E1F2", ink: "#5A4A96" },
];

export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<
  CategoryId,
  (typeof CATEGORIES)[number]
>;

export type DefaultActivity = {
  slug: string;
  name: string;
  shortName: string;
  category: CategoryId;
  icon: string;
  shape: string;
  color: string;
  defaultMinutes: number;
};

export const DEFAULT_ACTIVITIES: DefaultActivity[] = [
  { slug: "read", name: "Read or listen to a book", shortName: "Read / Listen", category: "craft", icon: "book", shape: "read", color: "#7FD3B9", defaultMinutes: 30 },
  { slug: "call-friend", name: "Call a friend", shortName: "Call a friend", category: "people", icon: "call", shape: "friend", color: "#FC9F7E", defaultMinutes: 30 },
  { slug: "parents", name: "Call mom and dad", shortName: "Call parents", category: "people", icon: "parents", shape: "call", color: "#D4896E", defaultMinutes: 30 },
  {
    slug: "creative-project",
    name: "Chip away at a creative project",
    shortName: "Creative Project",
    category: "craft",
    icon: "project",
    shape: "make",
    color: "#E8C98A",
    defaultMinutes: 45,
  },
  { slug: "sauna", name: "Sauna", shortName: "Sauna", category: "body", icon: "sauna", shape: "unwind", color: "#D4896E", defaultMinutes: 25 },
  { slug: "workout", name: "Workout", shortName: "Workout", category: "body", icon: "workout", shape: "lift", color: "#9FDCD5", defaultMinutes: 45 },
  { slug: "walk", name: "Go for a walk", shortName: "Walk", category: "body", icon: "walk", shape: "walk", color: "#7FD3B9", defaultMinutes: 40 },
  { slug: "healthy", name: "Eat something healthy", shortName: "Eat healthy", category: "body", icon: "food", shape: "cook", color: "#B7D4C4", defaultMinutes: 30 },
  { slug: "invest", name: "Buy long-term investments", shortName: "Invest", category: "wealth", icon: "invest", shape: "plan", color: "#C1B1D8", defaultMinutes: 20 },
  { slug: "content", name: "Create original content", shortName: "Create content", category: "craft", icon: "content", shape: "photo", color: "#E8C98A", defaultMinutes: 45 },
  { slug: "smoothie", name: "Eat a smoothie", shortName: "Smoothie", category: "body", icon: "smoothie", shape: "water", color: "#B7D4C4", defaultMinutes: 15 },
  { slug: "guitar", name: "Practice guitar", shortName: "Practice Guitar", category: "craft", icon: "guitar", shape: "music", color: "#D4896E", defaultMinutes: 20 },
  { slug: "unplug", name: "Unplug from my phone", shortName: "Unplug", category: "body", icon: "unplug", shape: "breathe", color: "#A8B4D8", defaultMinutes: 45 },
  { slug: "text-friend", name: "Text a friend", shortName: "Text a friend", category: "people", icon: "text", shape: "letter", color: "#E8B0B4", defaultMinutes: 10 },
  { slug: "whatsapp-add", name: "Add someone to WhatsApp", shortName: "Add on WhatsApp", category: "people", icon: "whatsapp-add", shape: "friend", color: "#E4D2B0", defaultMinutes: 10 },
  { slug: "whatsapp-post", name: "Post to WhatsApp community", shortName: "WhatsApp post", category: "people", icon: "whatsapp-post", shape: "letter", color: "#C1B1D8", defaultMinutes: 10 },
  { slug: "donate", name: "Donate money", shortName: "Donate", category: "wealth", icon: "donate", shape: "kindness", color: "#7FD3B9", defaultMinutes: 10 },
  { slug: "date", name: "Plan a date", shortName: "Plan a date", category: "people", icon: "date", shape: "friend", color: "#FC9F7E", defaultMinutes: 30 },
  { slug: "with-baby", name: "With baby, no phone", shortName: "With baby", category: "people", icon: "baby", shape: "family", color: "#E8A8A4", defaultMinutes: 30 },
  { slug: "ticktick-task", name: "TickTick task", shortName: "TickTick", category: "craft", icon: "project", shape: "focus", color: "#A8B4D8", defaultMinutes: 30 },
];

export const DEFAULT_BY_SLUG = Object.fromEntries(DEFAULT_ACTIVITIES.map((activity) => [activity.slug, activity])) as Record<
  string,
  DefaultActivity
>;

export function defaultMinutesFor(slug: string | null | undefined): number {
  if (!slug) return 30;
  return DEFAULT_BY_SLUG[slug]?.defaultMinutes ?? 30;
}

export function defaultLookFor(slug: string | null | undefined): { shape: string; color: string } {
  const found = slug ? DEFAULT_BY_SLUG[slug] : null;
  return { shape: found?.shape ?? "focus", color: found?.color ?? "#9FDCD5" };
}

export function targetFromMinutes(minutes: number): 30 | 45 | 60 | null {
  if (minutes === 30 || minutes === 45 || minutes === 60) return minutes;
  return null;
}

export const DEFAULT_PIN_SLUGS = ["workout", "read", "call-friend", "creative-project", "sauna", "guitar", "with-baby"];

export function isWalkActivity(activity: { slug?: string | null; name?: string; shortName?: string; activityName?: string }): boolean {
  if (activity.slug === "walk") return true;
  const label = `${activity.name ?? ""} ${activity.shortName ?? ""} ${activity.activityName ?? ""}`.toLowerCase();
  return /\bwalk\b/.test(label);
}

export function formatSteps(steps: number | null | undefined): string | null {
  if (steps == null || !Number.isFinite(steps)) return null;
  return `${Math.round(steps).toLocaleString("en-US")} steps`;
}

export const TARGETS: { label: string; value: number | null }[] = [
  { label: "15m", value: 15 },
  { label: "30m", value: 30 },
  { label: "45m", value: 45 },
  { label: "60m", value: 60 },
  { label: "Open", value: null },
];
