import { defaultMinutesFor } from "./catalog";
import { extractDurationMinutes, extractTimeRef, guessLogTitle, matchActivity, parseLogPhrase } from "./parse-log";
import { blockDurationMs, sameDay, startOfDay } from "./time";
import type { Activity, Block, PhraseAlias } from "./types";

export type CoachPick = {
  activityId: string;
  slug: string | null;
  name: string;
  shortName: string;
  minutes: number;
  line: string;
  source: "heuristic" | "ai";
  ticktickTitle: string | null;
};

export type CoachAsk =
  | { kind: "suggest"; pick: CoachPick }
  | {
      kind: "log";
      activityId: string;
      activityName: string;
      minutes: number;
      note: string;
      startedAt: string;
      endedAt: string;
      line: string;
      rememberPhrase: string | null;
      matchSource: "exact" | "learned" | "synonym";
    }
  | {
      kind: "unmatched";
      title: string;
      minutes: number;
      note: string;
      startedAt: string;
      endedAt: string;
      line: string;
    }
  | { kind: "none"; line: string };

export type CoachContext = {
  now: Date;
  activities: Activity[];
  pins: string[];
  blocks: Block[];
  ticktickTitles: string[];
  timeZone?: string;
  aliases?: PhraseAlias[];
};

const LOW_ENERGY = new Set(["walk", "unplug", "read", "smoothie", "sauna", "healthy", "with-baby"]);
const MORNING = ["walk", "workout", "smoothie", "healthy", "read"];
const AFTERNOON = ["creative-project", "guitar", "content", "walk", "call-friend"];
const EVENING = ["read", "call-friend", "unplug", "with-baby", "sauna", "guitar"];
const NIGHT = ["unplug", "read", "with-baby"];

export function timeBucket(now: Date): "morning" | "afternoon" | "evening" | "night" {
  const hour = now.getHours();
  if (hour >= 5 && hour < 11) return "morning";
  if (hour >= 11 && hour < 16) return "afternoon";
  if (hour >= 16 && hour < 21) return "evening";
  return "night";
}

function daysSince(iso: string | null, now: Date): number {
  if (!iso) return 21;
  const then = startOfDay(new Date(iso)).getTime();
  return Math.max(0, Math.round((startOfDay(now).getTime() - then) / 86_400_000));
}

function lastDone(blocks: Block[], activityId: string): string | null {
  const found = blocks.find((block) => block.activityId === activityId);
  return found?.startedAt ?? null;
}

function doneToday(blocks: Block[], activityId: string, now: Date): boolean {
  return blocks.some((block) => block.activityId === activityId && sameDay(new Date(block.startedAt), now));
}

function preferredSlugs(bucket: ReturnType<typeof timeBucket>): string[] {
  if (bucket === "morning") return MORNING;
  if (bucket === "afternoon") return AFTERNOON;
  if (bucket === "evening") return EVENING;
  return NIGHT;
}

function voiceFor(
  activity: Activity,
  days: number,
  minutes: number,
  bucket: ReturnType<typeof timeBucket>,
  ticktickTitle: string | null,
  neverDone: boolean,
): string {
  if (ticktickTitle) return `${ticktickTitle} is still open. ${minutes} minutes would move it.`;
  if (neverDone) return `${activity.shortName} hasn't shown up yet. ${minutes} minutes is plenty.`;
  if (days >= 4) return `${activity.shortName} has been quiet for ${days} days. ${minutes} minutes is plenty.`;
  if (bucket === "morning") return `A ${minutes}-minute ${activity.shortName.toLowerCase()} would start the day cleanly.`;
  if (bucket === "night") return `${activity.shortName} is a gentle place to land. ${minutes} minutes, then rest.`;
  return `${activity.shortName} fits this stretch. ${minutes} minutes, then put the phone down.`;
}

export function rankCoachPicks(
  context: CoachContext,
  options?: { minutes?: number | null; lowEnergy?: boolean; skipIds?: string[]; pinnedOnly?: boolean },
): CoachPick[] {
  const visible = context.activities.filter((activity) => !activity.archived && activity.slug !== "ticktick-task");
  const bucket = timeBucket(context.now);
  const preferred = preferredSlugs(bucket);
  const skip = new Set(options?.skipIds ?? []);
  const pins = new Set(context.pins);
  const pinnedVisible = visible.filter((activity) => pins.has(activity.id));
  const pool = options?.pinnedOnly && pinnedVisible.length > 0 ? pinnedVisible : visible;

  const ranked = pool
    .filter((activity) => !skip.has(activity.id))
    .map((activity) => {
      const last = lastDone(context.blocks, activity.id);
      const days = daysSince(last, context.now);
      const minutes = defaultMinutesFor(activity.slug);
      const ticktickTitle =
        context.ticktickTitles.find((title) => matchActivity([activity], title)?.id === activity.id) ?? null;
      let score = days * 3;
      if (!doneToday(context.blocks, activity.id, context.now)) score += 8;
      if (pins.has(activity.id)) score += 16;
      if ((activity.slug === "whatsapp-add" || activity.slug === "whatsapp-post" || activity.slug === "donate" || activity.slug === "invest") && !pins.has(activity.id)) {
        score -= 10;
      }
      const pref = preferred.indexOf(activity.slug ?? "");
      if (pref >= 0) score += 10 - pref;
      if (options?.lowEnergy && activity.slug && LOW_ENERGY.has(activity.slug)) score += 12;
      if (options?.minutes != null) {
        score += minutes <= options.minutes ? 8 : -Math.min(12, minutes - options.minutes);
      }
      if (ticktickTitle) score += 14;
      return { activity, days, minutes, score, ticktickTitle, neverDone: !last };
    })
    .sort((a, b) => b.score - a.score || a.activity.name.localeCompare(b.activity.name));

  return ranked.map((item) => ({
    activityId: item.activity.id,
    slug: item.activity.slug,
    name: item.activity.name,
    shortName: item.activity.shortName,
    minutes: options?.minutes != null ? Math.min(item.minutes, Math.max(10, options.minutes)) : item.minutes,
    line: voiceFor(
      item.activity,
      item.days,
      options?.minutes != null ? Math.min(item.minutes, Math.max(10, options.minutes)) : item.minutes,
      bucket,
      item.ticktickTitle,
      item.neverDone,
    ),
    source: "heuristic" as const,
    ticktickTitle: item.ticktickTitle,
  }));
}

export function heuristicNext(context: CoachContext, swap = 0): CoachPick | null {
  const picks = rankCoachPicks(context, { pinnedOnly: true });
  if (picks.length === 0) return null;
  return picks[swap % picks.length] ?? picks[0] ?? null;
}

function askedMinutes(text: string): number | null {
  const match = text.toLowerCase().match(/\b(\d{1,3})\s*(?:minutes?|mins?|m)\b/);
  if (!match) return null;
  const value = Number(match[1]);
  return value >= 5 && value <= 180 ? value : null;
}

function looksLikeAsk(text: string): boolean {
  return /\?|what should|what's a good|whats a good|low energy|tired|only have|i have \d|suggest|next block|what now/i.test(text);
}

function looksLikeLog(text: string): boolean {
  return /\b(just|did|done|finished|practiced|walked|called|read|logged|for \d)\b/i.test(text);
}

function noteFromLog(text: string, activity: Activity, preservedPhrase?: string | null): string {
  let cleaned = text.replace(/\b(just|i|I've|i've)\b/gi, " ");
  const labels = [activity.name, activity.shortName];
  for (const label of labels) {
    cleaned = cleaned.replace(new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "ig"), " ");
  }
  cleaned = cleaned
    .replace(/\b(practiced|practising|practicing|played)\s+guitar\b/gi, " ")
    .replace(/\b\d{1,3}\s*(?:minutes?|mins?|m)\b/gi, " ")
    .replace(/\b(for|about|around|today|yesterday|of)\b/gi, " ")
    .replace(/\b(?:at|around|about)\s*\d{1,4}(?::\d{2})?\b/gi, " ")
    .replace(/[.,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const preserved = preservedPhrase?.trim() ?? "";
  if (preserved && !cleaned.toLowerCase().includes(preserved.toLowerCase())) {
    cleaned = cleaned ? `${preserved} · ${cleaned}` : preserved;
  }
  if (!cleaned || cleaned.length < 3) return preserved.slice(0, 140);
  return cleaned.slice(0, 140);
}

export function heuristicAsk(text: string, context: CoachContext): CoachAsk {
  const phrase = text.trim();
  if (!phrase) return { kind: "none", line: "Say a block, or ask what fits." };

  if (looksLikeAsk(phrase) && !looksLikeLog(phrase)) {
    const minutes = askedMinutes(phrase);
    const lowEnergy = /\b(low energy|tired|gentle|easy)\b/i.test(phrase);
    const pick = rankCoachPicks(context, { minutes, lowEnergy })[0];
    if (!pick) return { kind: "none", line: "Pin a Good Block and I can suggest one." };
    return { kind: "suggest", pick };
  }

  const parsed = parseLogPhrase(phrase, context.activities, context.now, context.timeZone, context.aliases ?? []);
  if (parsed.matched && parsed.activityId && parsed.activityName) {
    const matched = context.activities.find((activity) => activity.id === parsed.activityId);
    const note = matched ? noteFromLog(phrase, matched, parsed.preservedPhrase) : "";
    return {
      kind: "log",
      activityId: parsed.activityId,
      activityName: parsed.activityName,
      minutes: parsed.durationMinutes,
      note,
      startedAt: parsed.startedAt.toISOString(),
      endedAt: parsed.endedAt.toISOString(),
      line: `${parsed.activityName} · ${parsed.durationMinutes} min`,
      rememberPhrase: parsed.rememberPhrase,
      matchSource: parsed.matchSource ?? "exact",
    };
  }

  const duration = extractDurationMinutes(phrase);
  const timeRef = extractTimeRef(phrase, context.now);
  if (duration != null || !timeRef.justNow || looksLikeLog(phrase)) {
    const title = guessLogTitle(phrase);
    return {
      kind: "unmatched",
      title,
      minutes: parsed.durationMinutes,
      note: "",
      startedAt: parsed.startedAt.toISOString(),
      endedAt: parsed.endedAt.toISOString(),
      line: `${title} · ${parsed.durationMinutes} min`,
    };
  }

  const pick = heuristicNext(context);
  if (pick) return { kind: "suggest", pick: { ...pick, line: "I can start this one, or you can name a block to log." } };
  return { kind: "none", line: "I could not match that yet. Try a block name, or ask what fits." };
}

export function compactCoachSummary(context: CoachContext) {
  const today = context.blocks.filter((block) => sameDay(new Date(block.startedAt), context.now));
  const recency = context.activities
    .filter((activity) => !activity.archived && activity.slug !== "ticktick-task")
    .map((activity) => ({
      id: activity.id,
      slug: activity.slug,
      name: activity.shortName,
      minutes: defaultMinutesFor(activity.slug),
      days: daysSince(lastDone(context.blocks, activity.id), context.now),
      today: doneToday(context.blocks, activity.id, context.now),
      pinned: context.pins.includes(activity.id),
    }));
  return {
    bucket: timeBucket(context.now),
    hour: context.now.getHours(),
    today: today.map((block) => ({
      name: block.shortName,
      minutes: Math.max(1, Math.round(blockDurationMs(block) / 60000)),
    })),
    recency,
    ticktick: context.ticktickTitles.slice(0, 5),
  };
}
