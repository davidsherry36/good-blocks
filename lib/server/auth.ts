import "server-only";

import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { sql, withTransaction } from "./db";

export const SESSION_COOKIE = "gb_session";
export const SESSION_MAX_AGE = 31536000;

const SCRYPT_KEYLEN = 64;
const EMAIL_MAX = 120;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 128;
const NAME_MAX = 80;

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  isOwner: boolean;
  autoTrackWalkSteps: boolean;
  hasApiToken: boolean;
};

type UserRow = {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  is_owner: boolean;
  api_token_hash: string | null;
  auto_track_walk_steps: boolean;
};

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function hashPassword(password: string, salt = randomBytes(16)): string {
  const hash = scryptSync(password, salt, SCRYPT_KEYLEN);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex) return false;
  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(hashHex, "hex");
  if (salt.length === 0 || expected.length !== SCRYPT_KEYLEN) return false;
  const actual = scryptSync(password, salt, SCRYPT_KEYLEN);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function mapUser(row: UserRow): AuthUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    isOwner: Boolean(row.is_owner),
    autoTrackWalkSteps: Boolean(row.auto_track_walk_steps),
    hasApiToken: Boolean(row.api_token_hash),
  };
}

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length < 3 || email.length > EMAIL_MAX) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

export function normalizePassword(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (value.length < PASSWORD_MIN || value.length > PASSWORD_MAX) return null;
  return value;
}

export function normalizeName(value: unknown, email: string): string {
  if (typeof value === "string") {
    const name = value.trim().slice(0, NAME_MAX);
    if (name) return name;
  }
  const local = email.split("@")[0] ?? "You";
  return local.slice(0, NAME_MAX) || "You";
}

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

export function readBearer(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (!header) return null;
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  return match?.[1] ?? null;
}

export function cookieSecure(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (proto === "https") return true;
  if (proto === "http") return false;
  try {
    const url = new URL(request.url);
    if (url.protocol === "https:") return true;
    if (url.hostname === "localhost" || url.hostname === "127.0.0.1") return false;
  } catch {
    // Fall through to the production default.
  }
  return process.env.NODE_ENV === "production";
}

export function sessionCookie(token: string, request: Request, maxAge = SESSION_MAX_AGE): string {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    `Max-Age=${maxAge}`,
  ];
  if (cookieSecure(request)) parts.push("Secure");
  return parts.join("; ");
}

export function clearSessionCookie(request: Request): string {
  return sessionCookie("", request, 0);
}

export async function userCount(): Promise<number> {
  const rows = await sql<{ n: number }>("select count(*)::int as n from users");
  return rows[0]?.n ?? 0;
}

export async function needsOwnerSetup(): Promise<boolean> {
  return (await userCount()) === 0;
}

async function claimExistingWorkspace(userId: string): Promise<void> {
  await withTransaction(async (query) => {
    const owners = await query<{ owner: string }>(
      `select owner from (
         select owner from profiles
         union select owner from activities
         union select owner from blocks
         union select owner from pins
         union select owner from active_timers
         union select owner from week_reflections
       ) claimed
       where owner is not null and owner <> $1`,
      [userId],
    );
    if (owners.length === 0) return;

    const ranked = await query<{ owner: string; n: number }>(
      `select owner, count(*)::int as n from blocks group by owner order by n desc, owner`,
    );
    const primary = ranked[0]?.owner ?? owners[0]!.owner;

    await query("update blocks set owner = $1, user_id = $1 where owner = $2", [userId, primary]);
    await query("update activities set owner = $1, user_id = $1 where owner = $2", [userId, primary]);
    await query("update pins set owner = $1, user_id = $1 where owner = $2", [userId, primary]);
    await query("update week_reflections set owner = $1, user_id = $1 where owner = $2", [userId, primary]);
    await query("update active_timers set owner = $1, user_id = $1 where owner = $2", [userId, primary]);
    await query("update profiles set owner = $1, user_id = $1 where owner = $2", [userId, primary]);

    for (const row of owners) {
      if (row.owner === primary) continue;
      const extras = await query<{ id: string; slug: string | null }>(
        "select id, slug from activities where owner = $1",
        [row.owner],
      );
      for (const activity of extras) {
        if (activity.slug) {
          const match = await query<{ id: string }>(
            "select id from activities where owner = $1 and slug = $2",
            [userId, activity.slug],
          );
          if (match[0]) {
            await query("update blocks set activity_id = $1, owner = $2, user_id = $2 where activity_id = $3", [
              match[0].id,
              userId,
              activity.id,
            ]);
            await query("delete from pins where activity_id = $1", [activity.id]);
            await query("delete from active_timers where activity_id = $1", [activity.id]);
            await query("delete from activities where id = $1", [activity.id]);
            continue;
          }
        }
        await query("update activities set owner = $1, user_id = $1 where id = $2", [userId, activity.id]);
        await query("update blocks set owner = $1, user_id = $1 where activity_id = $2", [userId, activity.id]);
      }
      await query("delete from pins where owner = $1", [row.owner]);
      await query("delete from active_timers where owner = $1", [row.owner]);
      await query("delete from week_reflections where owner = $1", [row.owner]);
      await query("delete from profiles where owner = $1", [row.owner]);
      await query("update blocks set owner = $1, user_id = $1 where owner = $2", [userId, row.owner]);
    }

    await query("update blocks set user_id = owner where user_id is null");
    await query("update activities set user_id = owner where user_id is null");
  });
}

export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_MAX_AGE * 1000);
  await sql("delete from sessions where expires_at <= now()");
  await sql(
    `insert into sessions (id, user_id, token_hash, expires_at)
     values ($1, $2, $3, $4)`,
    [randomUUID(), userId, hashToken(token), expires.toISOString()],
  );
  return token;
}

export async function destroySession(token: string | null): Promise<void> {
  if (!token) return;
  await sql("delete from sessions where token_hash = $1", [hashToken(token)]);
}

export async function getUserBySessionToken(token: string): Promise<AuthUser | null> {
  const rows = await sql<UserRow>(
    `select u.id, u.email, u.name, u.password_hash, u.is_owner, u.api_token_hash, u.auto_track_walk_steps
     from sessions s
     join users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now()`,
    [hashToken(token)],
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

export async function getUserByApiToken(token: string): Promise<AuthUser | null> {
  const rows = await sql<UserRow>(
    `select id, email, name, password_hash, is_owner, api_token_hash, auto_track_walk_steps
     from users where api_token_hash = $1`,
    [hashToken(token)],
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

export async function getUserById(id: string): Promise<AuthUser | null> {
  const rows = await sql<UserRow>(
    `select id, email, name, password_hash, is_owner, api_token_hash, auto_track_walk_steps
     from users where id = $1`,
    [id],
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

export async function createOwnerAccount(input: {
  email: string;
  password: string;
  name: string;
}): Promise<{ user: AuthUser; token: string } | "taken" | "exists"> {
  if (!(await needsOwnerSetup())) return "exists";
  const id = randomUUID();
  try {
    await sql(
      `insert into users (id, email, name, password_hash, is_owner)
       values ($1, $2, $3, $4, true)`,
      [id, input.email, input.name, hashPassword(input.password)],
    );
  } catch {
    if (!(await needsOwnerSetup())) return "exists";
    return "taken";
  }
  await claimExistingWorkspace(id);
  const user = await getUserById(id);
  if (!user) throw new Error("owner missing");
  const token = await createSession(id);
  return { user, token };
}

export async function createAccount(input: {
  email: string;
  password: string;
  name: string;
}): Promise<{ user: AuthUser; token: string } | "taken" | "setup"> {
  if (await needsOwnerSetup()) return "setup";
  const count = await userCount();
  if (count >= 100) return "taken";
  const id = randomUUID();
  try {
    await sql(
      `insert into users (id, email, name, password_hash, is_owner)
       values ($1, $2, $3, $4, false)`,
      [id, input.email, input.name, hashPassword(input.password)],
    );
  } catch {
    return "taken";
  }
  const user = await getUserById(id);
  if (!user) throw new Error("user missing");
  const token = await createSession(id);
  return { user, token };
}

export async function loginAccount(email: string, password: string): Promise<{ user: AuthUser; token: string } | null> {
  const rows = await sql<UserRow>(
    `select id, email, name, password_hash, is_owner, api_token_hash, auto_track_walk_steps
     from users where email = $1`,
    [email],
  );
  const row = rows[0];
  const dummy = "00".repeat(16) + ":" + "00".repeat(SCRYPT_KEYLEN);
  const ok = verifyPassword(password, row?.password_hash ?? dummy);
  if (!row || !ok) return null;
  const token = await createSession(row.id);
  return { user: mapUser(row), token };
}

export async function issueApiToken(userId: string): Promise<string> {
  const token = `gb_${randomBytes(24).toString("base64url")}`;
  await sql("update users set api_token_hash = $2 where id = $1", [userId, hashToken(token)]);
  return token;
}

export async function setAutoTrackWalkSteps(userId: string, enabled: boolean): Promise<void> {
  await sql("update users set auto_track_walk_steps = $2 where id = $1", [userId, enabled]);
}

export async function authenticateRequest(request: Request): Promise<AuthUser | null> {
  const bearer = readBearer(request);
  if (bearer) return getUserByApiToken(bearer);
  const cookie = readCookie(request, SESSION_COOKIE);
  if (cookie) return getUserBySessionToken(cookie);
  return null;
}
