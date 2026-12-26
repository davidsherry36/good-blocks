import "server-only";

import {
  compactCoachSummary,
  heuristicAsk,
  heuristicNext,
  rankCoachPicks,
  timeBucket,
  type CoachAsk,
  type CoachContext,
  type CoachPick,
} from "../coach";
import { isStoneId, STONE_IDS } from "../stones";
import { loadState } from "./data";
import { sql } from "./db";
import { listOpenTickTickTasks, ticktickStatus } from "./ticktick";
import type { AuthUser } from "./auth";

const MODEL = "grok-3-mini";

function apiKey(): string {
  return process.env.XAI_API_KEY?.trim() ?? "";
}

async function ticktickTitles(owner: string): Promise<string[]> {
  try {
    const status = await ticktickStatus(owner);
    if (!status.connected) return [];
    const tasks = await listOpenTickTickTasks(owner);
    return tasks.slice(0, 5).map((task) => task.title);
  } catch {
    return [];
  }
}

export async function coachContext(owner: string, user: AuthUser, timeZone?: string): Promise<CoachContext> {
  const state = await loadState(owner, user, user.name.trim()[0]?.toUpperCase() || "D");
  return {
    now: new Date(),
    activities: state.activities,
    pins: state.pins,
    blocks: state.blocks,
    ticktickTitles: await ticktickTitles(owner),
    timeZone,
    aliases: state.aliases,
  };
}

function cacheKey(context: CoachContext, swap: number): string {
  const today = context.blocks
    .filter((block) => new Date(block.startedAt).toDateString() === context.now.toDateString())
    .map((block) => block.id)
    .sort()
    .join(",");
  return ["v4", timeBucket(context.now), today, context.ticktickTitles.join("|"), String(swap)].join("::");
}

async function readCache(owner: string, key: string): Promise<CoachPick | null> {
  const rows = await sql<{ payload: string }>("select payload from coach_cache where owner = $1 and cache_key = $2", [owner, key]);
  if (!rows[0]?.payload) return null;
  try {
    return JSON.parse(rows[0].payload) as CoachPick;
  } catch {
    return null;
  }
}

async function writeCache(owner: string, key: string, pick: CoachPick): Promise<void> {
  await sql(
    `insert into coach_cache (owner, cache_key, payload, created_at)
     values ($1, $2, $3, now())
     on conflict (owner, cache_key) do update set payload = excluded.payload, created_at = now()`,
    [owner, key, JSON.stringify(pick)],
  );
}

async function askModel(system: string, user: string): Promise<string | null> {
  const key = apiKey();
  if (!key) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        authorization: `Bearer ${key}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.4,
        max_tokens: 180,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) return null;
    const data = (await response.json().catch(() => null)) as { choices?: { message?: { content?: string } }[] } | null;
    return data?.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function parseJson(text: string): Record<string, unknown> | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function aiNext(context: CoachContext, swap: number): Promise<CoachPick | null> {
  const fallback = heuristicNext(context, swap);
  const summary = compactCoachSummary(context);
  const raw = await askModel(
    "You are a sharp friend helping with Good Blocks. Reply with JSON only: {\"slug\":\"walk\",\"line\":\"...\"}. One short line. Name a concrete move and a duration. No lectures, guilt, or pep talks. Pick one slug from the list. Never invent a slug.",
    JSON.stringify({ swap, ...summary }),
  );
  if (!raw) return fallback;
  const parsed = parseJson(raw);
  const slug = typeof parsed?.slug === "string" ? parsed.slug : "";
  const line = typeof parsed?.line === "string" ? parsed.line.trim().slice(0, 160) : "";
  const picks = rankCoachPicks(context, { pinnedOnly: true });
  const chosen = picks.find((pick) => pick.slug === slug) ?? picks[swap % Math.max(1, picks.length)] ?? fallback;
  if (!chosen) return fallback;
  return { ...chosen, line: line || chosen.line, source: line ? "ai" : chosen.source };
}

export async function nextCoachPick(owner: string, user: AuthUser, swap = 0): Promise<CoachPick | null> {
  const context = await coachContext(owner, user);
  const key = cacheKey(context, swap);
  const cached = await readCache(owner, key);
  if (cached) return cached;
  const pick = apiKey() ? await aiNext(context, swap) : heuristicNext(context, swap);
  if (pick) await writeCache(owner, key, pick);
  return pick;
}

export async function answerCoachAsk(owner: string, user: AuthUser, text: string, timeZone?: string): Promise<CoachAsk> {
  const context = await coachContext(owner, user, timeZone);
  const fallback = heuristicAsk(text, context);
  if (!apiKey()) return fallback;
  const summary = compactCoachSummary(context);
  const raw = await askModel(
    `Classify the user line for Good Blocks. JSON only. If they want a suggestion: {"kind":"suggest","slug":"walk","line":"..."}. If they are logging a known block or a close synonym of one: {"kind":"log","slug":"workout","minutes":10,"note":"mobility","line":"..."}. Map close activities onto an existing slug, for example mobility onto workout. If nothing fits, craft a new stone block: {"kind":"unmatched","title":"Cold Plunge","minutes":20,"category":"body","stoneId":"swim","note":"","line":"..."}. category is body, people, craft, or wealth. stoneId must be one of: ${STONE_IDS.join(", ")}. Use only listed slugs for known blocks. Keep line to 1-2 short sentences.`,
    JSON.stringify({ text: text.slice(0, 240), aliases: context.aliases ?? [], ...summary }),
  );
  if (!raw) return fallback;
  const parsed = parseJson(raw);
  if (parsed?.kind === "suggest") {
    if (fallback.kind !== "suggest") return fallback;
    const slug = typeof parsed.slug === "string" ? parsed.slug : "";
    const pick = rankCoachPicks(context).find((item) => item.slug === slug);
    if (!pick) return fallback;
    const line = typeof parsed.line === "string" ? parsed.line.trim().slice(0, 160) : pick.line;
    return { kind: "suggest", pick: { ...pick, line, source: "ai" } };
  }
  if (parsed?.kind === "log") {
    const slug = typeof parsed.slug === "string" ? parsed.slug : "";
    const activity = context.activities.find((item) => item.slug === slug && !item.archived);
    if (!activity) return fallback;
    const minutes = typeof parsed.minutes === "number" && parsed.minutes >= 1 && parsed.minutes <= 180 ? Math.round(parsed.minutes) : 30;
    const local = fallback.kind === "log" || fallback.kind === "unmatched" ? fallback : null;
    const endedAt = local ? new Date(local.endedAt) : context.now;
    const startedAt = local ? new Date(local.startedAt) : new Date(endedAt.getTime() - minutes * 60_000);
    const localNote = fallback.kind === "log" ? fallback.note : "";
    const aiNote = typeof parsed.note === "string" ? parsed.note.trim().slice(0, 140) : "";
    const preserved = fallback.kind === "log" ? fallback.note : "";
    const note = [preserved, aiNote && !preserved.toLowerCase().includes(aiNote.toLowerCase()) ? aiNote : ""]
      .filter(Boolean)
      .join(preserved && aiNote ? " · " : "")
      .slice(0, 140) || localNote;
    const rememberPhrase =
      fallback.kind === "log" && fallback.activityId === activity.id
        ? fallback.rememberPhrase
        : fallback.kind === "unmatched"
          ? fallback.title.toLowerCase()
          : null;
    return {
      kind: "log",
      activityId: activity.id,
      activityName: activity.name,
      minutes: local?.minutes ?? minutes,
      note,
      startedAt: startedAt.toISOString(),
      endedAt: endedAt.toISOString(),
      line: typeof parsed.line === "string" ? parsed.line.trim().slice(0, 160) : `${activity.name} · ${minutes} min`,
      rememberPhrase,
      matchSource: fallback.kind === "log" && fallback.activityId === activity.id ? fallback.matchSource : rememberPhrase ? "synonym" : "exact",
    };
  }
  if (parsed?.kind === "unmatched" || (parsed?.kind === "log" && typeof parsed.slug !== "string")) {
    if (fallback.kind === "log") return fallback;
    if (fallback.kind === "unmatched") {
      const title = typeof parsed.title === "string" && parsed.title.trim() ? parsed.title.trim().slice(0, 40) : fallback.title;
      const minutes = typeof parsed.minutes === "number" && parsed.minutes >= 1 && parsed.minutes <= 180 ? Math.round(parsed.minutes) : fallback.minutes;
      const category = parsed.category === "body" || parsed.category === "people" || parsed.category === "craft" || parsed.category === "wealth" ? parsed.category : fallback.category;
      const stoneId = typeof parsed.stoneId === "string" && isStoneId(parsed.stoneId) ? parsed.stoneId : fallback.stoneId;
      const endedAt = new Date(fallback.endedAt);
      const startedAt = new Date(endedAt.getTime() - minutes * 60_000);
      return {
        ...fallback,
        title,
        minutes,
        category,
        stoneId,
        startedAt: startedAt.toISOString(),
        line: typeof parsed.line === "string" ? parsed.line.trim().slice(0, 160) : `${title} · ${minutes} min`,
      };
    }
  }
  return fallback;
}
