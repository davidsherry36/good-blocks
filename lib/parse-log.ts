import { defaultMinutesFor } from "./catalog";
import { addDays, startOfDay } from "./time";
import type { Activity } from "./types";

export type ParsedLog = {
  phrase: string;
  activityId: string | null;
  activityName: string | null;
  durationMinutes: number;
  startedAt: Date;
  endedAt: Date;
  intention: string;
  matched: boolean;
};

const ALIASES: Record<string, string[]> = {
  read: ["read or listen to a book", "read a book", "audiobook", "listened to", "listen to", "reading", "read", "book"],
  "call-friend": ["call a friend", "called a friend", "called friend", "phone a friend", "rang a friend"],
  parents: ["call mom and dad", "mom and dad", "mum and dad", "talked with mom", "talked to mom", "talked with dad", "talked to dad", "called mom", "called dad", "called mum", "parents", "mother", "father", "mom", "dad", "mum"],
  "creative-project": ["chip away at a creative project", "creative project", "worked on a project", "side project"],
  sauna: ["sauna"],
  workout: ["workout", "worked out", "exercise", "gym", "lifted", "lifting"],
  walk: ["go for a walk", "went for a walk", "walked", "walking", "walk"],
  healthy: ["eat something healthy", "ate something healthy", "healthy meal", "healthy food", "salad", "vegetables"],
  invest: ["buy long-term investments", "long-term investments", "investments", "invested", "investing", "invest"],
  content: ["create original content", "original content", "wrote content", "created content", "content"],
  smoothie: ["eat a smoothie", "drank a smoothie", "smoothie"],
  guitar: ["practice guitar", "practiced guitar", "practising guitar", "practicing guitar", "guitar"],
  unplug: ["unplug from my phone", "unplugged", "phone away", "unplug"],
  "text-friend": ["text a friend", "texted a friend", "texted friend", "messaged a friend"],
  "whatsapp-add": ["add someone to whatsapp", "added someone to whatsapp", "added on whatsapp", "whatsapp add"],
  "whatsapp-post": ["post to whatsapp community", "posted to whatsapp", "whatsapp community", "whatsapp post"],
  donate: ["donate money", "donated money", "donation", "charity", "donated", "donate"],
  date: ["plan a date", "planned a date", "date night", "date"],
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9:.\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function wordNumber(value: string): number | null {
  const map: Record<string, number> = {
    a: 1,
    an: 1,
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    eight: 8,
    nine: 9,
    ten: 10,
    fifteen: 15,
    twenty: 20,
    thirty: 30,
    forty: 40,
    fortyfive: 45,
    sixty: 60,
  };
  return map[value] ?? null;
}

export function extractDurationMinutes(text: string): number | null {
  const n = normalize(text);
  if (/\bhalf an hour\b|\bhalf hour\b|\ba half hour\b/.test(n)) return 30;
  if (/\ban hour and a half\b|\bone and a half hours?\b/.test(n)) return 90;
  if (/\ban hour\b|\bone hour\b|\b1 hour\b/.test(n)) return 60;

  const combo = n.match(/\b(\d+)\s*(?:h|hr|hrs|hour|hours)\s*(?:and\s*)?(\d+)\s*(?:m|min|mins|minute|minutes)?\b/);
  if (combo) return Number(combo[1]) * 60 + Number(combo[2]);

  const compact = n.match(/\b(\d+)\s*h\s*(\d+)\s*m\b/);
  if (compact) return Number(compact[1]) * 60 + Number(compact[2]);

  const hours = n.match(/\b(\d+)\s*(?:h|hr|hrs|hour|hours)\b/);
  if (hours) return Number(hours[1]) * 60;

  const mins = n.match(/\b(\d+)\s*(?:m|min|mins|minute|minutes)\b/);
  if (mins) return Number(mins[1]);

  const words = n.match(/\b(a|an|one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|forty|sixty)\s+(?:minutes?|mins?)\b/);
  if (words) return wordNumber(words[1]!);

  return null;
}

type TimeRef = {
  dayOffset: number;
  hour: number | null;
  minute: number | null;
  justNow: boolean;
};

function parseClock(hourRaw: string, minuteRaw: string | undefined, meridiem: string | undefined): { hour: number; minute: number } | null {
  let hour = Number(hourRaw);
  const minute = minuteRaw ? Number(minuteRaw) : 0;
  if (!Number.isFinite(hour) || !Number.isFinite(minute) || minute > 59) return null;
  const mer = meridiem?.replace(/\./g, "");
  if (mer === "pm" && hour < 12) hour += 12;
  if (mer === "am" && hour === 12) hour = 0;
  if (!mer && hour > 23) return null;
  if (hour > 23) return null;
  return { hour, minute };
}

export function extractTimeRef(text: string, now: Date): TimeRef {
  const n = normalize(text);
  const yesterday = /\byesterday\b/.test(n);
  const dayOffset = yesterday ? -1 : 0;

  if (/\bjust now\b|\bright now\b/.test(n)) {
    return { dayOffset: 0, hour: null, minute: null, justNow: true };
  }

  const clock = n.match(/\b(?:at|around|about)?\s*(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)\b/);
  if (clock) {
    const parsed = parseClock(clock[1]!, clock[2], clock[3]);
    if (parsed) return { dayOffset, hour: parsed.hour, minute: parsed.minute, justNow: false };
  }

  const twentyFour = n.match(/\b(?:at|around|about)\s*(\d{1,2}):(\d{2})\b/);
  if (twentyFour) {
    const parsed = parseClock(twentyFour[1]!, twentyFour[2], undefined);
    if (parsed) return { dayOffset, hour: parsed.hour, minute: parsed.minute, justNow: false };
  }

  if (/\bthis morning\b|\byesterday morning\b|\bmorning\b/.test(n)) {
    return { dayOffset, hour: 8, minute: 0, justNow: false };
  }
  if (/\bthis afternoon\b|\byesterday afternoon\b|\bafternoon\b/.test(n)) {
    return { dayOffset, hour: 14, minute: 0, justNow: false };
  }
  if (/\bthis evening\b|\byesterday evening\b|\btonight\b|\bevening\b/.test(n)) {
    return { dayOffset, hour: 19, minute: 0, justNow: false };
  }
  if (/\blast night\b/.test(n)) {
    return { dayOffset: -1, hour: 20, minute: 0, justNow: false };
  }

  void now;
  return { dayOffset: 0, hour: null, minute: null, justNow: true };
}

function scoreActivity(activity: Activity, text: string): number {
  const n = normalize(text);
  let score = 0;
  const name = normalize(activity.name);
  const shortName = normalize(activity.shortName);
  if (name && n.includes(name)) score = Math.max(score, 80 + name.length);
  if (shortName && shortName.length > 2 && n.includes(shortName)) score = Math.max(score, 60 + shortName.length);

  const aliases = activity.slug ? ALIASES[activity.slug] ?? [] : [];
  for (const alias of aliases) {
    const needle = normalize(alias);
    if (!needle) continue;
    const pattern = new RegExp(`(?:^|\\s)${needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$|\\s)`);
    if (pattern.test(n)) {
      score = Math.max(score, 40 + needle.length);
    }
  }

  if (activity.slug === "whatsapp-add" || activity.slug === "whatsapp-post") {
    if (/\bwhatsapp\b/.test(n)) score = Math.max(score, activity.slug === "whatsapp-post" && /\b(post|posted|community)\b/.test(n) ? 70 : 50);
  }
  return score;
}

export function matchActivity(activities: Activity[], text: string): Activity | null {
  const visible = activities.filter((activity) => !activity.archived);
  let best: Activity | null = null;
  let bestScore = 0;
  for (const activity of visible) {
    const score = scoreActivity(activity, text);
    if (score > bestScore) {
      best = activity;
      bestScore = score;
    }
  }
  return bestScore >= 40 ? best : null;
}

function atLocal(day: Date, hour: number, minute: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute, 0, 0);
}

export function parseLogPhrase(text: string, activities: Activity[], now = new Date()): ParsedLog {
  const phrase = text.trim();
  const activity = matchActivity(activities, phrase);
  const duration = extractDurationMinutes(phrase) ?? defaultMinutesFor(activity?.slug);
  const timeRef = extractTimeRef(phrase, now);
  const day = addDays(startOfDay(now), timeRef.dayOffset);

  let startedAt: Date;
  let endedAt: Date;
  if (timeRef.justNow || timeRef.hour == null) {
    endedAt = now;
    startedAt = new Date(now.getTime() - duration * 60_000);
  } else {
    startedAt = atLocal(day, timeRef.hour, timeRef.minute ?? 0);
    if (timeRef.dayOffset === 0 && startedAt.getTime() > now.getTime() + 5 * 60_000) {
      startedAt = atLocal(addDays(day, -1), timeRef.hour, timeRef.minute ?? 0);
    }
    endedAt = new Date(startedAt.getTime() + duration * 60_000);
    if (endedAt.getTime() > now.getTime() + 5 * 60_000) {
      endedAt = now;
      startedAt = new Date(endedAt.getTime() - duration * 60_000);
    }
  }

  return {
    phrase,
    activityId: activity?.id ?? null,
    activityName: activity?.name ?? null,
    durationMinutes: duration,
    startedAt,
    endedAt,
    intention: phrase.slice(0, 280),
    matched: Boolean(activity),
  };
}
