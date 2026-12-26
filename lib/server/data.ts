import "server-only";

import { randomUUID } from "node:crypto";
import { DEFAULT_ACTIVITIES, DEFAULT_PIN_SLUGS } from "../catalog";
import { isMineralColor } from "../shapes";
import { isStoneId, resolveStoneId } from "../stones";
import { dayKey, startOfWeek } from "../time";
import type { Activity, AppState, Block, CategoryId, PhraseAlias, Timer } from "../types";
import type { AuthUser } from "./auth";
import { sql, withTransaction, type QueryFn } from "./db";

const CATEGORIES = new Set(["body", "people", "craft", "wealth"]);

type ActivityRow = {
  id: string;
  slug: string | null;
  name: string;
  short_name: string;
  category: string;
  icon: string;
  shape: string;
  color: string;
  custom: boolean;
  archived: boolean;
};

type BlockRow = {
  id: string;
  activity_id: string;
  name: string;
  short_name: string;
  slug: string | null;
  category: string;
  icon: string;
  shape: string;
  color: string;
  started_at: Date | string;
  ended_at: Date | string;
  pause_ms: number;
  intention: string;
  target_minutes: number | null;
  source: string;
  steps: number | null;
  ticktick_task_id: string | null;
  ticktick_project_id: string | null;
  ticktick_title: string | null;
  ticktick_completed: boolean | null;
  one_off_name: string | null;
};

type TimerRow = {
  activity_id: string;
  name: string;
  short_name: string;
  category: string;
  icon: string;
  shape: string;
  color: string;
  started_at: Date | string;
  accumulated_pause_ms: number;
  paused_at: Date | string | null;
  target_minutes: number | null;
  intention: string;
  ticktick_task_id: string | null;
  ticktick_project_id: string | null;
  ticktick_title: string | null;
  mega_stone_id: string | null;
  mega_title: string | null;
};

function iso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function categoryOf(value: string): CategoryId {
  return CATEGORIES.has(value) ? (value as CategoryId) : "craft";
}

function mapActivity(row: ActivityRow): Activity {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    shortName: row.short_name,
    category: categoryOf(row.category),
    icon: row.icon,
    shape: resolveStoneId(row.shape, row.slug, row.name),
    color: row.color || "#9FDCD5",
    custom: Boolean(row.custom),
    archived: Boolean(row.archived),
  };
}

function mapBlock(row: BlockRow): Block {
  return {
    id: row.id,
    activityId: row.activity_id,
    activityName: row.one_off_name?.trim() || row.name,
    shortName: row.one_off_name?.trim() || row.short_name,
    slug: row.slug,
    category: categoryOf(row.category),
    icon: row.icon,
    shape: resolveStoneId(row.shape, row.slug, row.one_off_name || row.name),
    color: row.color || "#9FDCD5",
    startedAt: iso(row.started_at),
    endedAt: iso(row.ended_at),
    pauseMs: Number(row.pause_ms) || 0,
    intention: row.intention ?? "",
    targetMinutes: row.target_minutes == null ? null : Number(row.target_minutes),
    source: row.source,
    steps: row.steps == null ? null : Number(row.steps),
    ticktickTaskId: row.ticktick_task_id ?? null,
    ticktickProjectId: row.ticktick_project_id ?? null,
    ticktickTitle: row.ticktick_title ?? null,
    ticktickCompleted: Boolean(row.ticktick_completed),
    oneOffName: row.one_off_name ?? null,
  };
}

function mapTimer(row: TimerRow): Timer {
  return {
    activityId: row.activity_id,
    activityName: row.name,
    shortName: row.short_name,
    category: categoryOf(row.category),
    icon: row.icon,
    shape: resolveStoneId(row.shape, null, row.name),
    color: row.color || "#9FDCD5",
    startedAt: iso(row.started_at),
    accumulatedPauseMs: Number(row.accumulated_pause_ms) || 0,
    pausedAt: row.paused_at ? iso(row.paused_at) : null,
    targetMinutes: row.target_minutes == null ? null : Number(row.target_minutes),
    intention: row.intention ?? "",
    ticktickTaskId: row.ticktick_task_id ?? null,
    ticktickProjectId: row.ticktick_project_id ?? null,
    ticktickTitle: row.ticktick_title ?? null,
    megaStoneId: row.mega_stone_id ?? null,
    megaTitle: row.mega_title ?? null,
  };
}

async function syncDefaultActivities(owner: string): Promise<void> {
  for (const [index, activity] of DEFAULT_ACTIVITIES.entries()) {
    await sql(
      `update activities
       set name = $3, short_name = $4, category = $5, icon = $6
       where owner = $1 and slug = $2 and custom = false`,
      [owner, activity.slug, activity.name, activity.shortName, activity.category, activity.icon],
    );
    const existing = await sql<{ id: string }>(
      "select id from activities where owner = $1 and slug = $2",
      [owner, activity.slug],
    );
    if (existing.length > 0) continue;
    const inserted = await sql<{ id: string }>(
      `insert into activities (id, owner, user_id, slug, name, short_name, category, icon, shape, color, custom, archived, sort_order)
       values ($1, $2, $2, $3, $4, $5, $6, $7, $8, $9, false, false, $10)
       on conflict do nothing
       returning id`,
      [randomUUID(), owner, activity.slug, activity.name, activity.shortName, activity.category, activity.icon, activity.shape, activity.color, index],
    );
    if (inserted[0] && DEFAULT_PIN_SLUGS.includes(activity.slug)) {
      await sql(
        `insert into pins (owner, user_id, activity_id, position)
         values ($1, $1, $2, coalesce((select max(position) + 1 from pins where owner = $1), 0))
         on conflict do nothing`,
        [owner, inserted[0].id],
      );
    }
  }
}

export async function ensureSeed(owner: string): Promise<void> {
  const existing = await sql<{ owner: string }>("select owner from profiles where owner = $1", [owner]);
  if (existing.length > 0) {
    await syncDefaultActivities(owner);
    await sql(
      `insert into pins (owner, user_id, activity_id, position)
       select $1, $1, id, coalesce((select max(position) + 1 from pins where owner = $1), 0)
       from activities
       where owner = $1 and slug = 'guitar' and archived = false
       on conflict do nothing`,
      [owner],
    );
    return;
  }

  await withTransaction(async (query) => {
    const claimed = await query<{ owner: string }>(
      "insert into profiles (owner, user_id) values ($1, $1) on conflict do nothing returning owner",
      [owner],
    );
    if (claimed.length === 0) return;

    for (const [index, activity] of DEFAULT_ACTIVITIES.entries()) {
      await query(
        `insert into activities (id, owner, user_id, slug, name, short_name, category, icon, shape, color, custom, archived, sort_order)
         values ($1, $2, $2, $3, $4, $5, $6, $7, $8, $9, false, false, $10)
         on conflict do nothing`,
        [randomUUID(), owner, activity.slug, activity.name, activity.shortName, activity.category, activity.icon, activity.shape, activity.color, index],
      );
    }

    for (const [index, slug] of DEFAULT_PIN_SLUGS.entries()) {
      await query(
        `insert into pins (owner, user_id, activity_id, position)
         select $1, $1, id, $3 from activities where owner = $1 and slug = $2
         on conflict do nothing`,
        [owner, slug, index],
      );
    }
  });
}

export async function loadState(owner: string, user: AuthUser, initial: string): Promise<AppState> {
  await ensureSeed(owner);
  const activities = await sql<ActivityRow>(
    `select id, slug, name, short_name, category, icon, shape, color, custom, archived
     from activities where owner = $1
     order by sort_order, name`,
    [owner],
  );
  const pins = await sql<{ activity_id: string }>(
    "select activity_id from pins where owner = $1 order by position, activity_id",
    [owner],
  );
  const blocks = await sql<BlockRow>(
    `select b.id, b.activity_id, a.name, a.short_name, a.slug, a.category, a.icon, a.shape, a.color,
            b.started_at, b.ended_at, b.pause_ms, b.intention, b.target_minutes, b.source, b.steps,
            b.ticktick_task_id, b.ticktick_project_id, b.ticktick_title, b.ticktick_completed, b.one_off_name
     from blocks b
     join activities a on a.id = b.activity_id
     where b.owner = $1
     order by b.started_at desc
     limit 5000`,
    [owner],
  );
  const timers = await sql<TimerRow>(
    `select t.activity_id, a.name, a.short_name, a.category, a.icon, a.shape, a.color,
            t.started_at, t.accumulated_pause_ms, t.paused_at, t.target_minutes, t.intention,
            t.ticktick_task_id, t.ticktick_project_id, t.ticktick_title,
            t.mega_stone_id, m.title as mega_title
     from active_timers t
     join activities a on a.id = t.activity_id
     left join mega_stones m on m.id = t.mega_stone_id and m.owner = t.owner
     where t.owner = $1`,
    [owner],
  );
  const mappedBlocks = blocks.map(mapBlock);
  const weekStart = dayKey(startOfWeek(new Date()));
  const reflections = await sql<{ note: string }>(
    "select note from week_reflections where owner = $1 and week_start = $2",
    [owner, weekStart],
  );
  return {
    viewer: { name: user.name, initial, email: user.email, isOwner: user.isOwner },
    settings: { autoTrackWalkSteps: user.autoTrackWalkSteps, hasApiToken: user.hasApiToken },
    activities: activities.map(mapActivity),
    pins: pins.map((row) => row.activity_id),
    blocks: mappedBlocks,
    timer: timers[0] ? mapTimer(timers[0]) : null,
    hasDemo: mappedBlocks.some((block) => block.source === "demo"),
    weekStart,
    weekReflection: reflections[0]?.note ?? "",
    intentions: await listIntentions(owner, dayKey(new Date())),
    intentionDay: dayKey(new Date()),
    aliases: await listPhraseAliases(owner),
  };
}

export async function listPhraseAliases(owner: string): Promise<PhraseAlias[]> {
  const rows = await sql<{ phrase: string; activity_id: string }>(
    "select phrase, activity_id from phrase_aliases where owner = $1 order by phrase",
    [owner],
  );
  return rows.map((row) => ({ phrase: row.phrase, activityId: row.activity_id }));
}

export async function savePhraseAlias(owner: string, phrase: string, activityId: string): Promise<"saved" | "missing" | "full"> {
  const cleaned = phrase.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 40);
  if (!cleaned) return "missing";
  const owned = await sql<{ id: string }>(
    "select id from activities where owner = $1 and id = $2 and archived = false and coalesce(slug, '') <> 'one-off'",
    [owner, activityId],
  );
  if (!owned[0]) return "missing";
  const count = await sql<{ n: number }>("select count(*)::int as n from phrase_aliases where owner = $1", [owner]);
  const existing = await sql<{ phrase: string }>("select phrase from phrase_aliases where owner = $1 and phrase = $2", [owner, cleaned]);
  if (!existing[0] && (count[0]?.n ?? 0) >= 80) return "full";
  await sql(
    `insert into phrase_aliases (owner, phrase, activity_id)
     values ($1, $2, $3)
     on conflict (owner, phrase) do update set activity_id = excluded.activity_id`,
    [owner, cleaned, activityId],
  );
  return "saved";
}

export async function deletePhraseAlias(owner: string, phrase: string): Promise<void> {
  const cleaned = phrase.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 40);
  if (!cleaned) return;
  await sql("delete from phrase_aliases where owner = $1 and phrase = $2", [owner, cleaned]);
}

export async function listIntentions(owner: string, day: string): Promise<{ activityId: string; position: number }[]> {
  const rows = await sql<{ activity_id: string; position: number }>(
    "select activity_id, position from day_intentions where owner = $1 and day_key = $2 order by position, activity_id",
    [owner, day],
  );
  return rows.map((row) => ({ activityId: row.activity_id, position: Number(row.position) || 0 }));
}

export async function saveIntentions(owner: string, day: string, activityIds: string[]): Promise<void> {
  const unique = [...new Set(activityIds)].slice(0, 24);
  await withTransaction(async (query) => {
    await query("delete from day_intentions where owner = $1 and day_key = $2", [owner, day]);
    for (const [position, activityId] of unique.entries()) {
      const owned = await query("select id from activities where owner = $1 and id = $2 and archived = false", [owner, activityId]);
      if (!owned[0]) continue;
      await query(
        "insert into day_intentions (owner, day_key, activity_id, position) values ($1, $2, $3, $4)",
        [owner, day, activityId, position],
      );
    }
  });
}

export async function clearIntention(owner: string, day: string, activityId: string): Promise<void> {
  await sql("delete from day_intentions where owner = $1 and day_key = $2 and activity_id = $3", [owner, day, activityId]);
}

export async function saveWeekReflection(owner: string, weekStart: string, note: string): Promise<void> {
  await sql(
    `insert into week_reflections (owner, user_id, week_start, note, updated_at)
     values ($1, $1, $2, $3, now())
     on conflict (owner, week_start) do update set note = excluded.note, updated_at = now(), user_id = excluded.user_id`,
    [owner, weekStart, note],
  );
}

async function ownedActivity(query: QueryFn, owner: string, activityId: string, allowArchived = false) {
  const rows = await query<ActivityRow>(
    `select id, slug, name, short_name, category, icon, custom, archived
     from activities where owner = $1 and id = $2`,
    [owner, activityId],
  );
  const row = rows[0];
  if (!row) return null;
  if (!allowArchived && row.archived) return null;
  return mapActivity(row);
}

export async function startTimer(
  owner: string,
  activityId: string,
  targetMinutes: number | null,
  intention: string,
  link?: { taskId: string; projectId: string; title: string } | null,
  megaStoneId?: string | null,
): Promise<"started" | "missing" | "busy"> {
  return withTransaction(async (query) => {
    const activity = await ownedActivity(query, owner, activityId);
    if (!activity) return "missing";
    const existing = await query("select owner from active_timers where owner = $1", [owner]);
    if (existing.length > 0) return "busy";
    await query(
      `insert into active_timers (
         owner, user_id, activity_id, started_at, accumulated_pause_ms, paused_at, target_minutes, intention,
         ticktick_task_id, ticktick_project_id, ticktick_title, mega_stone_id, updated_at
       )
       values ($1, $1, $2, now(), 0, null, $3, $4, $5, $6, $7, $8, now())`,
      [owner, activityId, targetMinutes, intention, link?.taskId ?? null, link?.projectId ?? null, link?.title ?? null, megaStoneId ?? null],
    );
    return "started";
  });
}

export async function pauseTimer(owner: string): Promise<boolean> {
  const rows = await sql(
    `update active_timers
     set paused_at = now(), updated_at = now()
     where owner = $1 and paused_at is null
     returning owner`,
    [owner],
  );
  return rows.length > 0;
}

export async function resumeTimer(owner: string): Promise<boolean> {
  const rows = await sql(
    `update active_timers
     set accumulated_pause_ms = accumulated_pause_ms + greatest(0, floor(extract(epoch from (now() - paused_at)) * 1000))::int,
         paused_at = null,
         updated_at = now()
     where owner = $1 and paused_at is not null
     returning owner`,
    [owner],
  );
  return rows.length > 0;
}

export async function setTimerIntention(owner: string, intention: string): Promise<boolean> {
  const rows = await sql(
    `update active_timers set intention = $2, updated_at = now() where owner = $1 returning owner`,
    [owner, intention],
  );
  return rows.length > 0;
}

export async function setTimerStartedAt(owner: string, startedAt: Date): Promise<"updated" | "missing" | "invalid"> {
  const rows = await sql<{ started_at: Date | string; paused_at: Date | string | null }>(
    "select started_at, paused_at from active_timers where owner = $1",
    [owner],
  );
  const timer = rows[0];
  if (!timer) return "missing";
  const limit = timer.paused_at ? new Date(timer.paused_at).getTime() : Date.now();
  if (startedAt.getTime() > limit + 5_000) return "invalid";
  if (limit - startedAt.getTime() > 24 * 60 * 60_000) return "invalid";
  const updated = await sql(
    `update active_timers set started_at = $2, updated_at = now() where owner = $1 returning owner`,
    [owner, startedAt.toISOString()],
  );
  return updated.length > 0 ? "updated" : "missing";
}

export async function stopTimer(
  owner: string,
  save: boolean,
  times?: { startedAt?: Date; endedAt?: Date; intention?: string },
): Promise<{ result: "saved" | "discarded" | "missing" | "invalid"; blockId: string | null; slug: string | null; activityName: string | null }> {
  return withTransaction(async (query) => {
    const rows = await query<TimerRow & { pause_ms: number }>(
      `select t.activity_id, a.name, a.short_name, a.category, a.icon, a.shape, a.color,
              t.started_at, t.accumulated_pause_ms, t.paused_at, t.target_minutes, t.intention,
              t.ticktick_task_id, t.ticktick_project_id, t.ticktick_title,
              t.mega_stone_id, null as mega_title,
              (t.accumulated_pause_ms + case
                 when t.paused_at is null then 0
                 else greatest(0, floor(extract(epoch from (now() - t.paused_at)) * 1000))::int
               end) as pause_ms
       from active_timers t
       join activities a on a.id = t.activity_id
       where t.owner = $1`,
      [owner],
    );
    const timer = rows[0];
    if (!timer) return { result: "missing", blockId: null, slug: null, activityName: null };
    let blockId: string | null = null;
    if (save) {
      const startedAt = times?.startedAt ?? new Date(iso(timer.started_at));
      const endedAt = times?.endedAt ?? new Date();
      if (endedAt.getTime() <= startedAt.getTime()) return { result: "invalid", blockId: null, slug: null, activityName: null };
      const duration = endedAt.getTime() - startedAt.getTime();
      if (duration < 60_000) return { result: "invalid", blockId: null, slug: null, activityName: null };
      if (duration > 12 * 60 * 60_000) return { result: "invalid", blockId: null, slug: null, activityName: null };
      if (endedAt.getTime() > Date.now() + 5 * 60_000) return { result: "invalid", blockId: null, slug: null, activityName: null };
      const count = await query<{ n: number }>("select count(*)::int as n from blocks where owner = $1", [owner]);
      if ((count[0]?.n ?? 0) >= 5000) throw new Error("log full");
      const pauseMs = times?.startedAt || times?.endedAt ? 0 : Number(timer.pause_ms) || 0;
      blockId = randomUUID();
      await query(
        `insert into blocks (
           id, owner, user_id, activity_id, started_at, ended_at, pause_ms, intention, target_minutes, source,
           ticktick_task_id, ticktick_project_id, ticktick_title, ticktick_completed, mega_stone_id
         )
         values ($1, $2, $2, $3, $4, $5, $6, $7, $8, 'timer', $9, $10, $11, false, $12)`,
        [
          blockId,
          owner,
          timer.activity_id,
          startedAt.toISOString(),
          endedAt.toISOString(),
          pauseMs,
          times?.intention ?? timer.intention ?? "",
          timer.target_minutes,
          timer.ticktick_task_id,
          timer.ticktick_project_id,
          timer.ticktick_title,
          timer.mega_stone_id,
        ],
      );
      if (timer.mega_stone_id) {
        const minutes = Math.max(1, Math.round((endedAt.getTime() - startedAt.getTime() - pauseMs) / 60000));
        await query(
          `insert into mega_sessions (id, owner, mega_id, block_id, minutes, note, started_at)
           values ($1, $2, $3, $4, $5, $6, $7)`,
          [randomUUID(), owner, timer.mega_stone_id, blockId, minutes, times?.intention ?? timer.intention ?? "", startedAt.toISOString()],
        );
      }
    }
    await query("delete from active_timers where owner = $1", [owner]);
    const slugRow = await query<{ slug: string | null }>("select slug from activities where id = $1", [timer.activity_id]);
    return {
      result: save ? "saved" : "discarded",
      blockId,
      slug: slugRow[0]?.slug ?? null,
      activityName: timer.name,
    };
  });
}

async function oneOffActivityId(owner: string): Promise<string> {
  const existing = await sql<{ id: string }>("select id from activities where owner = $1 and slug = 'one-off'", [owner]);
  if (existing[0]) return existing[0].id;
  const id = randomUUID();
  await sql(
    `insert into activities (id, owner, user_id, slug, name, short_name, category, icon, shape, color, custom, archived, sort_order)
     values ($1, $2, $2, 'one-off', 'One-off block', 'One-off', 'craft', 'custom', 'focus', '#E4D2B0', true, true, 2000)`,
    [id, owner],
  );
  return id;
}

export async function createManualBlock(
  owner: string,
  input: { activityId: string; startedAt: Date; endedAt: Date; intention: string; oneOffName?: string | null },
): Promise<{ result: "created" | "missing" | "full"; id: string | null; slug: string | null; activityName: string | null }> {
  const activityId = input.oneOffName ? await oneOffActivityId(owner) : input.activityId;
  const activity = await ownedActivity(sql, owner, activityId, Boolean(input.oneOffName));
  if (!activity) return { result: "missing", id: null, slug: null, activityName: null };
  const count = await sql<{ n: number }>("select count(*)::int as n from blocks where owner = $1", [owner]);
  if ((count[0]?.n ?? 0) >= 5000) return { result: "full", id: null, slug: null, activityName: null };
  const id = randomUUID();
  await sql(
    `insert into blocks (id, owner, user_id, activity_id, started_at, ended_at, pause_ms, intention, target_minutes, source, one_off_name)
     values ($1, $2, $2, $3, $4, $5, 0, $6, null, 'manual', $7)`,
    [id, owner, activityId, input.startedAt.toISOString(), input.endedAt.toISOString(), input.intention, input.oneOffName ?? null],
  );
  return { result: "created", id, slug: activity.slug, activityName: input.oneOffName || activity.name };
}

export async function updateBlock(
  owner: string,
  blockId: string,
  input: { activityId: string; startedAt: Date; endedAt: Date; intention: string; steps?: number | null },
): Promise<"updated" | "missing"> {
  const activity = await ownedActivity(sql, owner, input.activityId, true);
  if (!activity) return "missing";
  const rows = await sql(
    `update blocks
     set activity_id = $3, started_at = $4, ended_at = $5, intention = $6, pause_ms = 0,
         steps = case when $7::boolean then $8 else steps end
     where owner = $1 and id = $2
     returning id`,
    [
      owner,
      blockId,
      input.activityId,
      input.startedAt.toISOString(),
      input.endedAt.toISOString(),
      input.intention,
      input.steps !== undefined,
      input.steps ?? null,
    ],
  );
  return rows.length > 0 ? "updated" : "missing";
}

export async function markTickTickCompleted(owner: string, blockId: string): Promise<"updated" | "missing"> {
  const rows = await sql(
    `update blocks set ticktick_completed = true where owner = $1 and id = $2 returning id`,
    [owner, blockId],
  );
  return rows.length > 0 ? "updated" : "missing";
}

export async function tickTickLinkForBlock(
  owner: string,
  blockId: string,
): Promise<{ taskId: string; projectId: string; title: string; completed: boolean } | null> {
  const rows = await sql<{
    ticktick_task_id: string | null;
    ticktick_project_id: string | null;
    ticktick_title: string | null;
    ticktick_completed: boolean | null;
  }>(
    `select ticktick_task_id, ticktick_project_id, ticktick_title, ticktick_completed
     from blocks where owner = $1 and id = $2`,
    [owner, blockId],
  );
  const row = rows[0];
  if (!row?.ticktick_task_id || !row.ticktick_project_id) return null;
  return {
    taskId: row.ticktick_task_id,
    projectId: row.ticktick_project_id,
    title: row.ticktick_title ?? "",
    completed: Boolean(row.ticktick_completed),
  };
}

export async function updateBlockNote(
  owner: string,
  blockId: string,
  intention: string,
): Promise<"updated" | "missing"> {
  const rows = await sql(
    `update blocks set intention = $3 where owner = $1 and id = $2 returning id`,
    [owner, blockId, intention],
  );
  return rows.length > 0 ? "updated" : "missing";
}

export async function updateBlockSteps(
  owner: string,
  blockId: string,
  steps: number | null,
): Promise<"updated" | "missing"> {
  const rows = await sql(
    `update blocks set steps = $3 where owner = $1 and id = $2 returning id`,
    [owner, blockId, steps],
  );
  return rows.length > 0 ? "updated" : "missing";
}

export async function listWalksMissingSteps(owner: string) {
  return sql<{
    id: string;
    started_at: Date | string;
    ended_at: Date | string;
    name: string;
    slug: string | null;
  }>(
    `select b.id, b.started_at, b.ended_at, a.name, a.slug
     from blocks b
     join activities a on a.id = b.activity_id
     where b.owner = $1
       and b.steps is null
       and (a.slug = 'walk' or lower(a.name) like '%walk%' or lower(a.short_name) like '%walk%')
     order by b.started_at desc
     limit 100`,
    [owner],
  );
}

export async function syncWalkSteps(
  owner: string,
  walks: { id?: string; startedAt?: Date; endedAt?: Date; steps: number }[],
): Promise<{ updated: number; missing: number }> {
  let updated = 0;
  let missing = 0;
  for (const walk of walks) {
    if (walk.id) {
      const result = await updateBlockSteps(owner, walk.id, walk.steps);
      if (result === "updated") updated += 1;
      else missing += 1;
      continue;
    }
    if (!walk.startedAt || !walk.endedAt) {
      missing += 1;
      continue;
    }
    const rows = await sql<{ id: string }>(
      `select b.id
       from blocks b
       join activities a on a.id = b.activity_id
       where b.owner = $1
         and b.steps is null
         and (a.slug = 'walk' or lower(a.name) like '%walk%' or lower(a.short_name) like '%walk%')
         and b.started_at < $3
         and b.ended_at > $2
       order by b.started_at desc
       limit 1`,
      [owner, walk.startedAt.toISOString(), walk.endedAt.toISOString()],
    );
    if (!rows[0]) {
      missing += 1;
      continue;
    }
    await updateBlockSteps(owner, rows[0].id, walk.steps);
    updated += 1;
  }
  return { updated, missing };
}

export async function deleteBlock(owner: string, blockId: string): Promise<boolean> {
  const rows = await sql("delete from blocks where owner = $1 and id = $2 returning id", [owner, blockId]);
  return rows.length > 0;
}

export async function savePins(owner: string, activityIds: string[]): Promise<"saved" | "invalid"> {
  return withTransaction(async (query) => {
    if (activityIds.length > 40) return "invalid";
    const unique = [...new Set(activityIds)];
    if (unique.length !== activityIds.length) return "invalid";
    for (const id of unique) {
      const activity = await ownedActivity(query, owner, id);
      if (!activity) return "invalid";
    }
    await query("delete from pins where owner = $1", [owner]);
    for (const [index, id] of unique.entries()) {
      await query("insert into pins (owner, user_id, activity_id, position) values ($1, $1, $2, $3)", [owner, id, index]);
    }
    return "saved";
  });
}

export async function addActivity(
  owner: string,
  name: string,
  category: CategoryId,
  stoneId?: string | null,
): Promise<{ result: "created" | "duplicate" | "full"; id: string | null }> {
  const count = await sql<{ n: number }>(
    "select count(*)::int as n from activities where owner = $1 and custom = true and archived = false",
    [owner],
  );
  if ((count[0]?.n ?? 0) >= 30) return { result: "full", id: null };
  const dup = await sql<{ id: string }>(
    "select id from activities where owner = $1 and archived = false and lower(name) = lower($2)",
    [owner, name],
  );
  if (dup[0]) return { result: "duplicate", id: dup[0].id };
  const shortName = name.length > 22 ? `${name.slice(0, 21).trim()}…` : name;
  const id = randomUUID();
  const shape = resolveStoneId(stoneId, null, name);
  await sql(
    `insert into activities (id, owner, user_id, slug, name, short_name, category, icon, shape, color, custom, archived, sort_order)
     values ($1, $2, $2, null, $3, $4, $5, 'custom', $6, '#9FDCD5', true, false, 1000)`,
    [id, owner, name, shortName, category, shape],
  );
  return { result: "created", id };
}

export async function updateActivityLook(
  owner: string,
  activityId: string,
  shape: string,
  color: string,
): Promise<"updated" | "missing" | "invalid"> {
  if (!isStoneId(shape) || !isMineralColor(color)) return "invalid";
  const updated = await sql(
    `update activities set shape = $3, color = $4 where owner = $1 and id = $2 and archived = false returning id`,
    [owner, activityId, shape, color],
  );
  return updated.length > 0 ? "updated" : "missing";
}

export async function archiveActivity(owner: string, activityId: string): Promise<"archived" | "missing"> {
  return withTransaction(async (query) => {
    const rows = await query<{ custom: boolean }>(
      "select custom from activities where owner = $1 and id = $2 and archived = false",
      [owner, activityId],
    );
    if (!rows[0]?.custom) return "missing";
    const timer = await query("select owner from active_timers where owner = $1 and activity_id = $2", [owner, activityId]);
    if (timer.length > 0) return "missing";
    await query("update activities set archived = true where owner = $1 and id = $2", [owner, activityId]);
    await query("delete from pins where owner = $1 and activity_id = $2", [owner, activityId]);
    return "archived";
  });
}

export async function exportBlocks(owner: string) {
  return sql<BlockRow>(
    `select b.id, b.activity_id, a.name, a.short_name, a.slug, a.category, a.icon, a.shape, a.color,
            b.started_at, b.ended_at, b.pause_ms, b.intention, b.target_minutes, b.source, b.steps,
            b.ticktick_task_id, b.ticktick_project_id, b.ticktick_title, b.ticktick_completed
     from blocks b
     join activities a on a.id = b.activity_id
     where b.owner = $1
     order by b.started_at asc`,
    [owner],
  );
}

export function blockDurationMinutes(row: { started_at: Date | string; ended_at: Date | string; pause_ms: number }) {
  const start = new Date(row.started_at).getTime();
  const end = new Date(row.ended_at).getTime();
  return Math.max(0, Math.round((end - start - (Number(row.pause_ms) || 0)) / 60000));
}
