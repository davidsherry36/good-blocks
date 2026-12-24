import type { CategoryId } from "./types";

export const CATEGORIES: {
  id: CategoryId;
  name: string;
  short: string;
  color: string;
  ink: string;
}[] = [
  { id: "body", name: "Body & reset", short: "Body", color: "#2FC3DE", ink: "#1289A4" },
  { id: "people", name: "People & community", short: "People", color: "#F2705A", ink: "#C24B38" },
  { id: "craft", name: "Craft & mind", short: "Craft", color: "#F2B632", ink: "#C98F12" },
  { id: "wealth", name: "Wealth & generosity", short: "Wealth", color: "#8E6BD1", ink: "#6A4CB0" },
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
};

export const DEFAULT_ACTIVITIES: DefaultActivity[] = [
  { slug: "workout", name: "Workout", shortName: "Workout", category: "body", icon: "workout" },
  { slug: "sauna", name: "Sauna", shortName: "Sauna", category: "body", icon: "sauna" },
  { slug: "walk", name: "Go for a walk", shortName: "Walk", category: "body", icon: "walk" },
  { slug: "healthy", name: "Eat something healthy", shortName: "Eat healthy", category: "body", icon: "food" },
  { slug: "smoothie", name: "Eat a smoothie", shortName: "Smoothie", category: "body", icon: "smoothie" },
  { slug: "unplug", name: "Unplug from my phone", shortName: "Unplug", category: "body", icon: "unplug" },
  { slug: "date", name: "Plan a date", shortName: "Plan a date", category: "people", icon: "date" },
  { slug: "parents", name: "Call mom and dad", shortName: "Call parents", category: "people", icon: "parents" },
  { slug: "call-friend", name: "Call a friend", shortName: "Call a friend", category: "people", icon: "call" },
  { slug: "text-friend", name: "Text a friend", shortName: "Text a friend", category: "people", icon: "text" },
  { slug: "whatsapp-add", name: "Add someone to WhatsApp", shortName: "Add on WhatsApp", category: "people", icon: "whatsapp-add" },
  { slug: "whatsapp-post", name: "Post to WhatsApp community", shortName: "WhatsApp post", category: "people", icon: "whatsapp-post" },
  { slug: "read", name: "Read or listen to a book", shortName: "Read / Listen", category: "craft", icon: "book" },
  { slug: "guitar", name: "Practice guitar", shortName: "Practice Guitar", category: "craft", icon: "guitar" },
  { slug: "content", name: "Create original content", shortName: "Create content", category: "craft", icon: "content" },
  {
    slug: "creative-project",
    name: "Chip away at a start-to-finish creative project",
    shortName: "Creative Project",
    category: "craft",
    icon: "project",
  },
  { slug: "invest", name: "Buy long-term investments", shortName: "Invest", category: "wealth", icon: "invest" },
  { slug: "donate", name: "Donate money", shortName: "Donate", category: "wealth", icon: "donate" },
];

export const DEFAULT_PIN_SLUGS = ["workout", "read", "call-friend", "creative-project", "sauna", "guitar"];

export const TARGETS: { label: string; value: 30 | 45 | 60 | null }[] = [
  { label: "30m", value: 30 },
  { label: "45m", value: 45 },
  { label: "60m", value: 60 },
  { label: "Open", value: null },
];
