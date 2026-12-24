import type { CategoryId } from "./types";

export const CATEGORIES: {
  id: CategoryId;
  name: string;
  short: string;
  color: string;
  tint: string;
  ink: string;
}[] = [
  { id: "body", name: "Body & reset", short: "Body", color: "#5B9FE0", tint: "#D4E8FA", ink: "#2F6FA8" },
  { id: "people", name: "People & community", short: "People", color: "#E87868", tint: "#F8D4CC", ink: "#B55246" },
  { id: "craft", name: "Craft & mind", short: "Craft", color: "#E8955A", tint: "#F8DCC8", ink: "#B56A32" },
  { id: "wealth", name: "Wealth & generosity", short: "Wealth", color: "#8B7AD8", tint: "#E8E0FA", ink: "#5E4EAE" },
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
  defaultMinutes: number;
};

export const DEFAULT_ACTIVITIES: DefaultActivity[] = [
  { slug: "read", name: "Read or listen to a book", shortName: "Read / Listen", category: "craft", icon: "book", defaultMinutes: 30 },
  { slug: "call-friend", name: "Call a friend", shortName: "Call a friend", category: "people", icon: "call", defaultMinutes: 30 },
  { slug: "parents", name: "Call mom and dad", shortName: "Call parents", category: "people", icon: "parents", defaultMinutes: 20 },
  {
    slug: "creative-project",
    name: "Chip away at a creative project",
    shortName: "Creative Project",
    category: "craft",
    icon: "project",
    defaultMinutes: 45,
  },
  { slug: "sauna", name: "Sauna", shortName: "Sauna", category: "body", icon: "sauna", defaultMinutes: 25 },
  { slug: "workout", name: "Workout", shortName: "Workout", category: "body", icon: "workout", defaultMinutes: 45 },
  { slug: "walk", name: "Go for a walk", shortName: "Walk", category: "body", icon: "walk", defaultMinutes: 40 },
  { slug: "healthy", name: "Eat something healthy", shortName: "Eat healthy", category: "body", icon: "food", defaultMinutes: 30 },
  { slug: "invest", name: "Buy long-term investments", shortName: "Invest", category: "wealth", icon: "invest", defaultMinutes: 20 },
  { slug: "content", name: "Create original content", shortName: "Create content", category: "craft", icon: "content", defaultMinutes: 45 },
  { slug: "smoothie", name: "Eat a smoothie", shortName: "Smoothie", category: "body", icon: "smoothie", defaultMinutes: 15 },
  { slug: "guitar", name: "Practice guitar", shortName: "Practice Guitar", category: "craft", icon: "guitar", defaultMinutes: 30 },
  { slug: "unplug", name: "Unplug from my phone", shortName: "Unplug", category: "body", icon: "unplug", defaultMinutes: 45 },
  { slug: "text-friend", name: "Text a friend", shortName: "Text a friend", category: "people", icon: "text", defaultMinutes: 10 },
  { slug: "whatsapp-add", name: "Add someone to WhatsApp", shortName: "Add on WhatsApp", category: "people", icon: "whatsapp-add", defaultMinutes: 10 },
  { slug: "whatsapp-post", name: "Post to WhatsApp community", shortName: "WhatsApp post", category: "people", icon: "whatsapp-post", defaultMinutes: 10 },
  { slug: "donate", name: "Donate money", shortName: "Donate", category: "wealth", icon: "donate", defaultMinutes: 10 },
  { slug: "date", name: "Plan a date", shortName: "Plan a date", category: "people", icon: "date", defaultMinutes: 30 },
];

export const DEFAULT_BY_SLUG = Object.fromEntries(DEFAULT_ACTIVITIES.map((activity) => [activity.slug, activity])) as Record<
  string,
  DefaultActivity
>;

export function defaultMinutesFor(slug: string | null | undefined): number {
  if (!slug) return 30;
  return DEFAULT_BY_SLUG[slug]?.defaultMinutes ?? 30;
}

export function targetFromMinutes(minutes: number): 30 | 45 | 60 | null {
  if (minutes === 30 || minutes === 45 || minutes === 60) return minutes;
  return null;
}

export const DEFAULT_PIN_SLUGS = ["workout", "read", "call-friend", "creative-project", "sauna", "guitar"];

export const TARGETS: { label: string; value: number | null }[] = [
  { label: "15m", value: 15 },
  { label: "30m", value: 30 },
  { label: "45m", value: 45 },
  { label: "60m", value: 60 },
  { label: "Open", value: null },
];
