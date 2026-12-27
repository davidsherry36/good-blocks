import "server-only";

import { randomUUID } from "node:crypto";
import type { MegaBoard, MegaKind, MegaMilestone, MegaSession, MegaStatus, MegaStone } from "../mega";
import { createManualBlock, startTimer } from "./data";
import { sql, withTransaction } from "./db";

type StoneRow = {
  id: string;
  title: string;
  kind: string;
  status: string;
  horizon: string;
  target_date: Date | string | null;
  aim: string;
  stone_id: string;
  sealed_at: Date | string | null;
};

const STARTERS: {
  seedKey: string;
  title: string;
  kind: MegaKind;
  status: MegaStatus;
  horizon: string;
  aim: string;
  stoneId: string;
}[] = [
  {
    seedKey: "holiday-gift-mom",
    title: "AFS book",
    kind: "creative",
    status: "sealed",
    horizon: "3 months",
    aim: "A book we made about Mom — 3-month holiday gift",
    stoneId: "read",
  },
  {
    seedKey: "pasta-night-1",
    title: "Pasta-Making Night #1",
    kind: "community",
    status: "idea",
    horizon: "",
    aim: "Cook pasta together and keep the night easy.",
    stoneId: "cook",
  },
  {
    seedKey: "pasta-night-2",
    title: "Pasta-Making Night #2",
    kind: "community",
    status: "idea",
    horizon: "",
    aim: "A second pasta night, once the first one lands.",
    stoneId: "cook",
  },
  {
    seedKey: "april-listening-party",
    title: "April Birthday Record Listening Party",
    kind: "community",
    status: "idea",
    horizon: "April",
    aim: "Listen through a record with friends for the birthday.",
    stoneId: "music",
  },
];

function isoDate(value: Date | string | null): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function kindOf(value: string): MegaKind {
  return value === "community" ? "community" : "creative";
}

function statusOf(value: string): MegaStatus {
  if (value === "idea" || value === "sealed") return value;
  return "active";
}

export async function ensureMegaSeed(owner: string): Promise<void> {
  const seeded = await sql<{ owner: string }>("select owner from mega_seeds where owner = $1", [owner]);
  if (seeded[0]) return;
  await withTransaction(async (query) => {
    const again = await query<{ owner: string }>("select owner from mega_seeds where owner = $1", [owner]);
    if (again[0]) return;
    for (const starter of STARTERS) {
      await query(
        `insert into mega_stones (id, owner, user_id, title, kind, status, horizon, aim, stone_id, seed_key, sealed_at)
         values ($1, $2, $2, $3, $4, $5, $6, $7, $8, $9, case when $5 = 'sealed' then now() else null end)
         on conflict do nothing`,
        [randomUUID(), owner, starter.title, starter.kind, starter.status, starter.horizon, starter.aim, starter.stoneId, starter.seedKey],
      );
    }
    await query("insert into mega_seeds (owner) values ($1) on conflict do nothing", [owner]);
  });
}

export async function listMegaBoard(owner: string): Promise<MegaBoard> {
  await ensureMegaSeed(owner);
  const stones = await sql<StoneRow>(
    `select id, title, kind, status, horizon, target_date, aim, stone_id, sealed_at
     from mega_stones where owner = $1
     order by created_at`,
    [owner],
  );
  const milestones = await sql<{ id: string; mega_id: string; title: string; done: boolean }>(
    "select id, mega_id, title, done from mega_milestones where owner = $1 order by created_at",
    [owner],
  );
  const sessions = await sql<{ id: string; mega_id: string; minutes: number; note: string; started_at: Date | string }>(
    "select id, mega_id, minutes, note, started_at from mega_sessions where owner = $1 order by started_at desc",
    [owner],
  );
  const mapped = stones.map((row) => {
    const stoneSessions: MegaSession[] = sessions
      .filter((session) => session.mega_id === row.id)
      .map((session) => ({
        id: session.id,
        minutes: Number(session.minutes) || 0,
        note: session.note,
        startedAt: session.started_at instanceof Date ? session.started_at.toISOString() : new Date(session.started_at).toISOString(),
      }));
    const stoneMilestones: MegaMilestone[] = milestones
      .filter((milestone) => milestone.mega_id === row.id)
      .map((milestone) => ({ id: milestone.id, title: milestone.title, done: Boolean(milestone.done) }));
    const stone: MegaStone = {
      id: row.id,
      title: row.title,
      kind: kindOf(row.kind),
      status: statusOf(row.status),
      horizon: row.horizon,
      targetDate: isoDate(row.target_date),
      aim: row.aim,
      stoneId: row.stone_id,
      sessions: stoneSessions,
      milestones: stoneMilestones,
      minutes: stoneSessions.reduce((sum, session) => sum + session.minutes, 0),
      sealedAt: row.sealed_at ? (row.sealed_at instanceof Date ? row.sealed_at.toISOString() : new Date(row.sealed_at).toISOString()) : null,
    };
    return stone;
  });
  return {
    active: mapped.filter((stone) => stone.status === "active"),
    ideas: mapped.filter((stone) => stone.status === "idea"),
    sealed: mapped.filter((stone) => stone.status === "sealed"),
  };
}

export async function createMegaStone(
  owner: string,
  input: { title: string; kind: MegaKind; horizon: string; targetDate: string | null; aim: string },
): Promise<string> {
  await ensureMegaSeed(owner);
  const id = randomUUID();
  await sql(
    `insert into mega_stones (id, owner, user_id, title, kind, status, horizon, target_date, aim, stone_id)
     values ($1, $2, $2, $3, $4, 'active', $5, $6, $7, $8)`,
    [id, owner, input.title, input.kind, input.horizon, input.targetDate, input.aim, input.kind === "community" ? "family" : "make"],
  );
  return id;
}

async function ownedMega(owner: string, id: string): Promise<StoneRow | null> {
  const rows = await sql<StoneRow>(
    `select id, title, kind, status, horizon, target_date, aim, stone_id, sealed_at
     from mega_stones where owner = $1 and id = $2`,
    [owner, id],
  );
  return rows[0] ?? null;
}

export async function promoteMegaStone(owner: string, id: string): Promise<"promoted" | "missing"> {
  const stone = await ownedMega(owner, id);
  if (!stone || stone.status !== "idea") return "missing";
  await sql("update mega_stones set status = 'active' where owner = $1 and id = $2", [owner, id]);
  return "promoted";
}

export async function sealMegaStone(owner: string, id: string): Promise<"sealed" | "missing"> {
  const stone = await ownedMega(owner, id);
  if (!stone || stone.status !== "active") return "missing";
  await sql("update mega_stones set status = 'sealed', sealed_at = now() where owner = $1 and id = $2", [owner, id]);
  return "sealed";
}

export async function addMegaMilestone(owner: string, megaId: string, title: string): Promise<"added" | "missing"> {
  const stone = await ownedMega(owner, megaId);
  if (!stone || stone.status !== "active") return "missing";
  await sql("insert into mega_milestones (id, owner, mega_id, title) values ($1, $2, $3, $4)", [randomUUID(), owner, megaId, title]);
  return "added";
}

export async function toggleMegaMilestone(owner: string, milestoneId: string): Promise<"updated" | "missing"> {
  const rows = await sql(
    `update mega_milestones set done = not done where owner = $1 and id = $2 returning id`,
    [owner, milestoneId],
  );
  return rows.length > 0 ? "updated" : "missing";
}

async function activityForMega(owner: string, kind: MegaKind): Promise<string | null> {
  const slug = kind === "community" ? "call-friend" : "creative-project";
  const rows = await sql<{ id: string }>(
    "select id from activities where owner = $1 and slug = $2 and archived = false",
    [owner, slug],
  );
  if (rows[0]) return rows[0].id;
  const fallback = await sql<{ id: string }>(
    "select id from activities where owner = $1 and archived = false and coalesce(slug, '') <> 'one-off' order by sort_order limit 1",
    [owner],
  );
  return fallback[0]?.id ?? null;
}

export async function recordMegaSession(
  owner: string,
  megaId: string,
  input: { minutes: number; note: string; blockId?: string | null; startedAt?: Date },
): Promise<"saved" | "missing"> {
  const stone = await ownedMega(owner, megaId);
  if (!stone || stone.status === "idea") return "missing";
  const startedAt = input.startedAt ?? new Date(Date.now() - input.minutes * 60_000);
  await sql(
    `insert into mega_sessions (id, owner, mega_id, block_id, minutes, note, started_at)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [randomUUID(), owner, megaId, input.blockId ?? null, input.minutes, input.note, startedAt.toISOString()],
  );
  return "saved";
}

export async function logMegaSession(
  owner: string,
  megaId: string,
  minutes: number,
  note: string,
): Promise<"saved" | "missing" | "full"> {
  const stone = await ownedMega(owner, megaId);
  if (!stone || stone.status !== "active") return "missing";
  const endedAt = new Date();
  const startedAt = new Date(endedAt.getTime() - minutes * 60_000);
  const activityId = await activityForMega(owner, kindOf(stone.kind));
  if (!activityId) return "missing";
  const created = await createManualBlock(owner, {
    activityId,
    startedAt,
    endedAt,
    intention: note || stone.title,
  });
  if (created.result === "full") return "full";
  if (created.result !== "created" || !created.id) return "missing";
  await sql("update blocks set mega_stone_id = $3 where owner = $1 and id = $2", [owner, created.id, megaId]);
  await recordMegaSession(owner, megaId, { minutes, note, blockId: created.id, startedAt });
  return "saved";
}

export async function startQuickChip(owner: string, note: string): Promise<"started" | "missing" | "busy"> {
  const activityId = await activityForMega(owner, "creative");
  if (!activityId) return "missing";
  return startTimer(owner, activityId, null, note || "Quick carve", null, null);
}

export async function startMegaChip(owner: string, megaId: string): Promise<"started" | "missing" | "busy"> {
  const stone = await ownedMega(owner, megaId);
  if (!stone || stone.status !== "active") return "missing";
  const activityId = await activityForMega(owner, kindOf(stone.kind));
  if (!activityId) return "missing";
  const result = await startTimer(owner, activityId, null, stone.title, null, megaId);
  return result;
}

export async function megaTitleFor(owner: string, megaId: string | null): Promise<string | null> {
  if (!megaId) return null;
  const stone = await ownedMega(owner, megaId);
  return stone?.title ?? null;
}
