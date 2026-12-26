import { defaultMinutesFor } from "./catalog";
import { addDays, startOfDay, zonedLocalTime } from "./time";
import type { Activity, PhraseAlias } from "./types";

export type MatchSource = "exact" | "learned" | "synonym";

export type ActivityMatch = {
  activity: Activity;
  source: MatchSource;
  phrase: string | null;
};

export type ParsedLog = {
  phrase: string;
  activityId: string | null;
  activityName: string | null;
  durationMinutes: number;
  startedAt: Date;
  endedAt: Date;
  intention: string;
  matched: boolean;
  matchSource: MatchSource | null;
  rememberPhrase: string | null;
  preservedPhrase: string | null;
};

const ALIASES: Record<string, string[]> = {
  read: ["read or listen to a book", "read a book", "audiobook", "listened to", "listen to", "listening to a book", "reading", "read", "book"],
  "call-friend": ["call a friend", "called a friend", "called friend", "phone a friend", "rang a friend", "talked with a friend", "talked to a friend"],
  parents: ["call mom and dad", "mom and dad", "mum and dad", "talked with mom", "talked to mom", "talked with dad", "talked to dad", "talked with mum", "called mom", "called dad", "called mum", "parents", "mother", "father", "mom", "dad", "mum"],
  "creative-project": ["chip away at a creative project", "creative project", "worked on a project", "side project", "worked on my project"],
  sauna: ["sauna"],
  workout: ["workout", "worked out", "exercise", "gym", "lifted", "lifting", "lift"],
  walk: ["go for a walk", "went for a walk", "went on a walk", "walked", "walking", "walk"],
  healthy: ["eat something healthy", "ate something healthy", "eat healthy", "ate healthy", "healthy meal", "healthy food", "healthy", "salad", "vegetables"],
  invest: ["buy long-term investments", "long-term investments", "investments", "invested", "investing", "invest"],
  content: ["create original content", "original content", "wrote content", "created content", "made content", "content"],
  smoothie: ["eat a smoothie", "drank a smoothie", "had a smoothie", "made a smoothie", "smoothie"],
  guitar: ["practice guitar", "practiced guitar", "practising guitar", "practicing guitar", "played guitar", "guitar"],
  unplug: ["unplug from my phone", "unplugged from my phone", "unplugged", "phone away", "unplug"],
  "text-friend": ["text a friend", "texted a friend", "texted friend", "messaged a friend", "sent a text"],
  "whatsapp-add": ["add someone to whatsapp", "added someone to whatsapp", "added on whatsapp", "whatsapp add"],
  "whatsapp-post": ["post to whatsapp community", "posted to whatsapp", "whatsapp community", "whatsapp post"],
  donate: ["donate money", "donated money", "donation", "charity", "donated", "donate"],
  date: ["plan a date", "planned a date", "planning a date", "date night", "date"],
  "with-baby": [
    "with baby no phone",
    "phone free with baby",
    "phone-free with baby",
    "baby no phone",
    "time with baby",
    "with baby",
    "penny",
  ],
};

const SYNONYMS: Record<string, string[]> = {
  workout: ["mobility", "stretch", "stretching", "yoga", "pilates", "run", "running", "jog", "jogging", "strength", "weights"],
  walk: ["stroll", "hike", "hiking"],
  read: ["kindle"],
  guitar: ["ukulele", "uke"],
};

const WORD_VALUE: Record<string, number> = {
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
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
};

const WORD_NUM =
  "a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty";

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9:.\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function wordNumber(value: string): number | null {
  return WORD_VALUE[value] ?? null;
}

function compoundWordNumber(text: string): number | null {
  const parts = text.trim().split(/\s+/);
  if (parts.length === 1) return wordNumber(parts[0]!);
  if (parts.length === 2) {
    const tens = wordNumber(parts[0]!);
    const ones = wordNumber(parts[1]!);
    if (tens != null && tens >= 20 && ones != null && ones < 10) return tens + ones;
  }
  return null;
}

export function extractDurationMinutes(text: string): number | null {
  const n = normalize(text);
  if (/\bhalf an hour\b|\bhalf hour\b|\ba half hour\b/.test(n)) return 30;
  if (/\bquarter(?: of an)? hour\b|\ba quarter hour\b/.test(n)) return 15;
  if (/\ban hour and a half\b|\bone and a half hours?\b/.test(n)) return 90;
  if (/\ban hour\b|\bone hour\b|\b1 hour\b/.test(n)) return 60;

  const combo = n.match(/\b(\d+)\s*(?:h|hr|hrs|hour|hours)\s*(?:and\s*)?(\d+)\s*(?:m|min|mins|minute|minutes)?\b/);
  if (combo) return Number(combo[1]) * 60 + Number(combo[2]);

  const compact = n.match(/\b(\d+)\s*h\s*(\d+)\s*m\b/);
  if (compact) return Number(compact[1]) * 60 + Number(compact[2]);

  const hours = n.match(/\b(\d+)\s*(?:h|hr|hrs|hour|hours)\b/);
  if (hours) return Number(hours[1]) * 60;

  const wordHours = n.match(new RegExp(`\\b(${WORD_NUM})\\s+hours?\\b`));
  if (wordHours) {
    const value = compoundWordNumber(wordHours[1]!);
    if (value) return value * 60;
  }

  const mins = n.match(/\b(\d+)\s*(?:m|min|mins|minute|minutes)\b/);
  if (mins) return Number(mins[1]);

  const compound = n.match(new RegExp(`\\b((?:twenty|thirty|forty|fifty|sixty)\\s+(?:one|two|three|four|five|six|seven|eight|nine))\\s+(?:minutes?|mins?)\\b`));
  if (compound) return compoundWordNumber(compound[1]!);

  const words = n.match(new RegExp(`\\b(${WORD_NUM})\\s+(?:minutes?|mins?)\\b`));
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
  let hour = /^\d+$/.test(hourRaw) ? Number(hourRaw) : (wordNumber(hourRaw) ?? NaN);
  const minute = minuteRaw ? (/^\d+$/.test(minuteRaw) ? Number(minuteRaw) : (compoundWordNumber(minuteRaw) ?? NaN)) : 0;
  if (!Number.isFinite(hour) || !Number.isFinite(minute) || minute > 59) return null;
  const mer = meridiem?.replace(/\./g, "").replace(/\s+/g, "");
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

  const clock = n.match(
    /\b(?:at|around|about)?\s*(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?::(\d{2}))?\s*(a\.?\s*m\.?|p\.?\s*m\.?)\b/,
  );
  if (clock) {
    const parsed = parseClock(clock[1]!, clock[2], clock[3]);
    if (parsed) return { dayOffset, hour: parsed.hour, minute: parsed.minute, justNow: false };
  }

  const spokenMinutes = n.match(
    /\b(?:at|around|about)\s*(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,2})\s+(fifteen|thirty|forty five|fortyfive|\d{2})\s*(a\.?\s*m\.?|p\.?\s*m\.?)?\b/,
  );
  if (spokenMinutes) {
    const parsed = parseClock(spokenMinutes[1]!, spokenMinutes[2], spokenMinutes[3]);
    if (parsed) return { dayOffset, hour: parsed.hour, minute: parsed.minute, justNow: false };
  }

  const twentyFour = n.match(/\b(?:at|around|about)\s*(\d{1,2}):(\d{2})\b/);
  if (twentyFour) {
    const parsed = parseClock(twentyFour[1]!, twentyFour[2], undefined);
    if (parsed) return { dayOffset, hour: parsed.hour, minute: parsed.minute, justNow: false };
  }

  const compact = n.match(/\b(?:today\s+)?(?:at|around|about)\s*(\d{3,4})\b/);
  if (compact) {
    const raw = compact[1]!;
    const hour = raw.length === 3 ? Number(raw.slice(0, 1)) : Number(raw.slice(0, 2));
    const minute = Number(raw.slice(-2));
    if (minute <= 59 && hour <= 23) return { dayOffset, hour, minute, justNow: false };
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

export function normalizePhrase(text: string): string {
  return normalize(text);
}

function phraseInText(text: string, phrase: string): boolean {
  const needle = normalize(phrase);
  if (!needle) return false;
  const pattern = new RegExp(`(?:^|\\s)${needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$|\\s)`);
  return pattern.test(normalize(text));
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

export function matchLogActivity(activities: Activity[], text: string, aliases: PhraseAlias[] = []): ActivityMatch | null {
  const visible = activities.filter((activity) => !activity.archived && activity.slug !== "one-off");
  const exact = matchActivity(visible, text);
  if (exact) return { activity: exact, source: "exact", phrase: null };

  const learned = [...aliases]
    .map((alias) => ({ ...alias, phrase: normalize(alias.phrase) }))
    .filter((alias) => alias.phrase && phraseInText(text, alias.phrase))
    .sort((a, b) => b.phrase.length - a.phrase.length)[0];
  if (learned) {
    const activity = visible.find((item) => item.id === learned.activityId);
    if (activity) return { activity, source: "learned", phrase: learned.phrase };
  }

  for (const activity of visible) {
    const synonyms = activity.slug ? SYNONYMS[activity.slug] ?? [] : [];
    const hit = synonyms.find((synonym) => phraseInText(text, synonym));
    if (hit) return { activity, source: "synonym", phrase: hit };
  }

  const fuzzy = fuzzyMatch(visible, text);
  if (fuzzy) return fuzzy;

  const last = normalize(text).split(" ").filter(Boolean).at(-1) ?? "";
  if (last.length >= 3) {
    const hits: ActivityMatch[] = [];
    for (const activity of visible) {
      const names = [
        activity.name,
        activity.shortName,
        ...(activity.slug ? ALIASES[activity.slug] ?? [] : []),
        ...(activity.slug ? SYNONYMS[activity.slug] ?? [] : []),
      ]
        .map((value) => normalize(value))
        .filter((value) => value.startsWith(last) && value !== last);
      if (names[0]) hits.push({ activity, source: "exact", phrase: null });
    }
    if (hits.length === 1) return hits[0]!;
  }
  return null;
}

const STOP_TOKENS = new Set([
  "a", "an", "the", "of", "for", "to", "my", "and", "at", "today", "yesterday", "just", "did", "min", "mins", "minute", "minutes", "am", "pm",
]);

function editDistance(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const grid = Array.from({ length: rows }, () => Array<number>(cols).fill(0));
  for (let i = 0; i < rows; i++) grid[i]![0] = i;
  for (let j = 0; j < cols; j++) grid[0]![j] = j;
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      grid[i]![j] = Math.min(grid[i - 1]![j]! + 1, grid[i]![j - 1]! + 1, grid[i - 1]![j - 1]! + cost);
    }
  }
  return grid[a.length]![b.length]!;
}

function closeToken(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 3 || b.length < 3) return false;
  if (Math.abs(a.length - b.length) > 1) return false;
  return editDistance(a, b) <= 1;
}

function activityTokens(activity: Activity): string[] {
  const values = [
    activity.name,
    activity.shortName,
    ...(activity.slug ? ALIASES[activity.slug] ?? [] : []),
    ...(activity.slug ? SYNONYMS[activity.slug] ?? [] : []),
  ];
  return [...new Set(values.flatMap((value) => normalize(value).split(" ").filter((token) => token.length >= 3 && !STOP_TOKENS.has(token))))];
}

function fuzzyMatch(activities: Activity[], text: string): ActivityMatch | null {
  const input = normalize(text)
    .split(" ")
    .filter((token) => token && !/^\d+$/.test(token) && (!STOP_TOKENS.has(token) || token === "at"));
  if (input.length === 0) return null;

  let best: ActivityMatch | null = null;
  let bestScore = 0;
  let ties = 0;
  for (const activity of activities) {
    const vocab = activityTokens(activity);
    let score = 0;
    let distinctive = false;
    for (const token of input) {
      const hit = vocab.find((word) => word === token || closeToken(token, word) || (token.length >= 4 && word.startsWith(token)));
      if (!hit) continue;
      score += hit.length >= 5 ? 3 : 2;
      if (hit.length >= 5 || token.length >= 5) distinctive = true;
    }
    if (!distinctive && score < 4) continue;
    if (score > bestScore) {
      best = { activity, source: "exact", phrase: null };
      bestScore = score;
      ties = 1;
    } else if (score === bestScore && score > 0) {
      ties += 1;
    }
  }
  return ties === 1 ? best : null;
}

function atLocal(day: Date, hour: number, minute: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute, 0, 0);
}

export function guessLogTitle(text: string): string {
  const cleaned = text
    .replace(/\b\d{1,3}\s*(?:minutes?|mins?|m)\b/gi, " ")
    .replace(/\b(?:today|yesterday)\b/gi, " ")
    .replace(/\b(?:at|around|about)\s*\d{1,2}(?::?\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)?\b/gi, " ")
    .replace(/\b(?:just|of|for|a|an|the)\b/gi, " ")
    .replace(/[.,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "One-off block";
  return cleaned.replace(/\b\w/g, (letter) => letter.toUpperCase()).slice(0, 60);
}

export function parseLogPhrase(
  text: string,
  activities: Activity[],
  now = new Date(),
  timeZone?: string,
  aliases: PhraseAlias[] = [],
): ParsedLog {
  const phrase = text.trim();
  const match = matchLogActivity(activities, phrase, aliases);
  const activity = match?.activity ?? null;
  const duration = extractDurationMinutes(phrase) ?? defaultMinutesFor(activity?.slug);
  const timeRef = extractTimeRef(phrase, now);
  const day = addDays(startOfDay(now), timeRef.dayOffset);

  let startedAt: Date;
  let endedAt: Date;
  if (timeRef.justNow || timeRef.hour == null) {
    endedAt = now;
    startedAt = new Date(now.getTime() - duration * 60_000);
  } else if (timeZone) {
    startedAt = zonedLocalTime(timeZone, now, timeRef.dayOffset, timeRef.hour, timeRef.minute ?? 0);
    endedAt = new Date(startedAt.getTime() + duration * 60_000);
    if (endedAt.getTime() > now.getTime() + 5 * 60_000) {
      endedAt = now;
      startedAt = new Date(endedAt.getTime() - duration * 60_000);
    }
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
    matchSource: match?.source ?? null,
    rememberPhrase: match?.source === "synonym" ? match.phrase : null,
    preservedPhrase: match?.source === "learned" || match?.source === "synonym" ? match.phrase : null,
  };
}
