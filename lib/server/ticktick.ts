import "server-only";

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import type { TickTickStatus, TickTickTask } from "../ticktick";
import { sql } from "./db";

const API = "https://api.ticktick.com/open/v1";
const AUTHORIZE = "https://ticktick.com/oauth/authorize";
const TOKEN = "https://ticktick.com/oauth/token";
type ConnectionRow = {
  access_token_enc: string;
  refresh_token_enc: string | null;
  source: string;
};

type ProjectRow = {
  id?: string;
  name?: string;
  closed?: boolean;
  kind?: string;
};

type TaskRow = {
  id?: string;
  projectId?: string;
  title?: string;
  dueDate?: string;
  status?: number;
};

const MOCK_TASKS: TickTickTask[] = [
  { id: "mock-outline", projectId: "inbox", projectName: "Inbox", title: "Outline the next section", dueDate: null },
  { id: "mock-update", projectId: "mock-work", projectName: "Work", title: "Send the quiet update", dueDate: null },
  { id: "mock-plants", projectId: "mock-home", projectName: "Home", title: "Water the plants", dueDate: null },
];

function env(name: string): string {
  return process.env[name]?.trim() ?? "";
}

export function ticktickOAuthReady(): boolean {
  return Boolean(env("TICKTICK_CLIENT_ID") && env("TICKTICK_CLIENT_SECRET"));
}

export function ticktickEnvToken(): string {
  return env("TICKTICK_ACCESS_TOKEN");
}

export function ticktickRedirectUri(request: Request): string {
  const configured = env("TICKTICK_REDIRECT_URI");
  if (configured) return configured;
  return new URL("/api/ticktick/callback", request.url).toString();
}

async function ownerMayUseEnvToken(owner: string): Promise<boolean> {
  const rows = await sql<{ is_owner: boolean }>("select is_owner from users where id = $1", [owner]);
  return Boolean(rows[0]?.is_owner);
}

async function encryptionKey(): Promise<Buffer> {
  const existing = await sql<{ value: string }>("select value from app_keys where name = $1", ["ticktick"]);
  if (existing[0]?.value) return Buffer.from(existing[0].value, "base64");
  const created = randomBytes(32).toString("base64");
  await sql("insert into app_keys (name, value) values ($1, $2) on conflict (name) do nothing", ["ticktick", created]);
  const stored = await sql<{ value: string }>("select value from app_keys where name = $1", ["ticktick"]);
  if (!stored[0]?.value) throw new Error("Could not prepare TickTick storage.");
  return Buffer.from(stored[0].value, "base64");
}

async function encryptSecret(plain: string): Promise<string> {
  const key = await encryptionKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64");
}

async function decryptSecret(payload: string): Promise<string> {
  const key = await encryptionKey();
  const raw = Buffer.from(payload, "base64");
  const iv = raw.subarray(0, 12);
  const tag = raw.subarray(12, 28);
  const encrypted = raw.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}

export async function ticktickStatus(owner: string): Promise<TickTickStatus> {
  const rows = await sql<ConnectionRow>(
    "select access_token_enc, refresh_token_enc, source from ticktick_connections where owner = $1",
    [owner],
  );
  const source = rows[0]?.source;
  if (source === "env" && !(await ownerMayUseEnvToken(owner))) {
    return {
      connected: false,
      source: null,
      oauthAvailable: ticktickOAuthReady(),
      envTokenAvailable: false,
    };
  }
  return {
    connected: Boolean(rows[0]),
    source: source === "oauth" || source === "token" || source === "env" || source === "mock" ? source : rows[0] ? "token" : null,
    oauthAvailable: ticktickOAuthReady(),
    envTokenAvailable: Boolean(ticktickEnvToken()) && (await ownerMayUseEnvToken(owner)),
  };
}

export async function saveTickTickConnection(
  owner: string,
  accessToken: string,
  source: "oauth" | "token" | "env" | "mock",
  refreshToken?: string | null,
): Promise<void> {
  const access = await encryptSecret(accessToken);
  const refresh = refreshToken ? await encryptSecret(refreshToken) : null;
  await sql(
    `insert into ticktick_connections (owner, user_id, access_token_enc, refresh_token_enc, source, connected_at, updated_at)
     values ($1, $1, $2, $3, $4, now(), now())
     on conflict (owner) do update set
       access_token_enc = excluded.access_token_enc,
       refresh_token_enc = excluded.refresh_token_enc,
       source = excluded.source,
       updated_at = now()`,
    [owner, access, refresh, source],
  );
}

export async function clearTickTickConnection(owner: string): Promise<void> {
  await sql("delete from ticktick_connections where owner = $1", [owner]);
  await sql("delete from ticktick_mock_done where owner = $1", [owner]);
}

async function connectionFor(owner: string): Promise<{ token: string; source: string } | null> {
  const rows = await sql<ConnectionRow>(
    "select access_token_enc, refresh_token_enc, source from ticktick_connections where owner = $1",
    [owner],
  );
  if (!rows[0]) return null;
  if (rows[0].source === "env" && !(await ownerMayUseEnvToken(owner))) return null;
  return { token: await decryptSecret(rows[0].access_token_enc), source: rows[0].source };
}

async function ticktickFetch(token: string, path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${API}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      ...(init?.body ? { "content-type": "application/json" } : {}),
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
}

export async function validateTickTickToken(token: string): Promise<boolean> {
  const response = await ticktickFetch(token, "/project");
  return response.ok;
}

function asProjects(value: unknown): ProjectRow[] {
  return Array.isArray(value) ? (value as ProjectRow[]) : [];
}

function asTasks(value: unknown): TaskRow[] {
  if (Array.isArray(value)) return value as TaskRow[];
  if (value && typeof value === "object" && Array.isArray((value as { tasks?: unknown }).tasks)) {
    return (value as { tasks: TaskRow[] }).tasks;
  }
  return [];
}

async function projectTasks(token: string, projectId: string, projectName: string): Promise<TickTickTask[]> {
  const response = await ticktickFetch(token, `/project/${encodeURIComponent(projectId)}/data`);
  if (!response.ok) return [];
  const data = (await response.json().catch(() => null)) as { project?: ProjectRow; tasks?: TaskRow[] } | null;
  const name = data?.project?.name?.trim() || projectName;
  return asTasks(data)
    .filter((task) => task.id && task.title && (task.status == null || task.status === 0))
    .map((task) => ({
      id: String(task.id),
      projectId: String(task.projectId || projectId),
      projectName: name,
      title: String(task.title).slice(0, 180),
      dueDate: task.dueDate ? String(task.dueDate) : null,
    }));
}

async function mockTasks(owner: string): Promise<TickTickTask[]> {
  const done = await sql<{ task_id: string }>("select task_id from ticktick_mock_done where owner = $1", [owner]);
  const closed = new Set(done.map((row) => row.task_id));
  const tomorrow = new Date(Date.now() + 24 * 60 * 60_000).toISOString();
  return MOCK_TASKS.filter((task) => !closed.has(task.id)).map((task) =>
    task.id === "mock-outline" ? { ...task, dueDate: tomorrow } : task,
  );
}

export async function listOpenTickTickTasks(owner: string): Promise<TickTickTask[]> {
  const connection = await connectionFor(owner);
  if (!connection) throw new Error("Connect TickTick to see your open tasks.");
  if (connection.source === "mock") return mockTasks(owner);

  const projectsResponse = await ticktickFetch(connection.token, "/project");
  if (projectsResponse.status === 401 || projectsResponse.status === 403) {
    throw new Error("TickTick needs to be connected again.");
  }
  if (!projectsResponse.ok) throw new Error("Could not load TickTick projects.");
  const projects = asProjects(await projectsResponse.json().catch(() => []));
  const openProjects = projects.filter((project) => project.id && project.closed !== true && project.kind !== "NOTE");
  const tasks: TickTickTask[] = [];
  const seen = new Set<string>();

  const inboxListed = openProjects.some((project) => project.id === "inbox" || /^inbox/i.test(project.name ?? ""));
  if (!inboxListed) {
    for (const task of await projectTasks(connection.token, "inbox", "Inbox")) {
      if (seen.has(task.id)) continue;
      seen.add(task.id);
      tasks.push(task);
    }
  }

  for (const project of openProjects) {
    const projectId = String(project.id);
    const projectName = project.name?.trim() || (projectId === "inbox" ? "Inbox" : "TickTick");
    for (const task of await projectTasks(connection.token, projectId, projectName)) {
      if (seen.has(task.id)) continue;
      seen.add(task.id);
      tasks.push(task);
    }
  }

  return tasks.sort((a, b) => {
    if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    if (a.dueDate) return -1;
    if (b.dueDate) return 1;
    return a.title.localeCompare(b.title);
  });
}

export async function completeTickTickTask(owner: string, projectId: string, taskId: string): Promise<void> {
  const connection = await connectionFor(owner);
  if (!connection) throw new Error("Connect TickTick to check this off.");
  if (connection.source === "mock") {
    await sql(
      `insert into ticktick_mock_done (owner, task_id, completed_at)
       values ($1, $2, now())
       on conflict do nothing`,
      [owner, taskId],
    );
    return;
  }
  const response = await ticktickFetch(
    connection.token,
    `/project/${encodeURIComponent(projectId)}/task/${encodeURIComponent(taskId)}/complete`,
    { method: "POST" },
  );
  if (response.status === 401 || response.status === 403) throw new Error("TickTick needs to be connected again.");
  if (!response.ok) throw new Error("TickTick could not check that task off.");
}

export async function rememberOAuthState(owner: string, state: string): Promise<void> {
  await sql("delete from ticktick_oauth_states where created_at < now() - interval '30 minutes'");
  await sql("insert into ticktick_oauth_states (state, owner) values ($1, $2)", [state, owner]);
}

export async function takeOAuthState(state: string): Promise<string | null> {
  const rows = await sql<{ owner: string }>(
    "delete from ticktick_oauth_states where state = $1 returning owner",
    [state],
  );
  return rows[0]?.owner ?? null;
}

export function ticktickAuthorizeUrl(request: Request, state: string): string {
  const url = new URL(AUTHORIZE);
  url.searchParams.set("client_id", env("TICKTICK_CLIENT_ID"));
  url.searchParams.set("scope", "tasks:read tasks:write");
  url.searchParams.set("state", state);
  url.searchParams.set("redirect_uri", ticktickRedirectUri(request));
  url.searchParams.set("response_type", "code");
  return url.toString();
}

export async function exchangeTickTickCode(request: Request, code: string): Promise<{ accessToken: string; refreshToken: string | null }> {
  const body = new URLSearchParams({
    code,
    grant_type: "authorization_code",
    scope: "tasks:read tasks:write",
    redirect_uri: ticktickRedirectUri(request),
    client_id: env("TICKTICK_CLIENT_ID"),
    client_secret: env("TICKTICK_CLIENT_SECRET"),
  });
  const basic = Buffer.from(`${env("TICKTICK_CLIENT_ID")}:${env("TICKTICK_CLIENT_SECRET")}`).toString("base64");
  const response = await fetch(TOKEN, {
    method: "POST",
    headers: {
      authorization: `Basic ${basic}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body,
    cache: "no-store",
  });
  const data = (await response.json().catch(() => ({}))) as { access_token?: string; refresh_token?: string };
  if (!response.ok || !data.access_token) throw new Error("TickTick could not finish connecting.");
  return { accessToken: data.access_token, refreshToken: data.refresh_token ?? null };
}
