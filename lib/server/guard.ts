import "server-only";

import { unstable_rethrow } from "next/navigation";
import { authenticateRequest, readBearer, type AuthUser } from "./auth";

const NO_STORE = { "cache-control": "private, no-store" };

export type { AuthUser };

export function json(data: unknown, status = 200, extraHeaders?: HeadersInit): Response {
  const headers = new Headers(NO_STORE);
  if (extraHeaders) {
    const extra = new Headers(extraHeaders);
    extra.forEach((value, key) => headers.append(key, value));
  }
  return Response.json(data, { status, headers });
}

export function ownerKey(user: AuthUser): string {
  return user.id;
}

export function viewerInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed[0]!.toUpperCase() : "D";
}

export async function requireViewer(request: Request): Promise<AuthUser | Response> {
  const user = await authenticateRequest(request);
  if (!user) return json({ error: "Sign in to continue." }, 401);
  return user;
}

export function rejectCrossSite(request: Request): Response | null {
  if (request.method === "GET" || request.method === "HEAD") return null;
  if (readBearer(request)) return null;
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return null;
  if (site) return json({ error: "This request could not be verified." }, 403);
  const origin = request.headers.get("origin");
  if (!origin || origin === "null") return json({ error: "This request could not be verified." }, 403);
  return null;
}

export async function readJson(request: Request): Promise<Record<string, unknown> | Response> {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > 20_000) return json({ error: "That request is too large." }, 413);
  try {
    const body = (await request.json()) as unknown;
    if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Invalid request." }, 400);
    return body as Record<string, unknown>;
  } catch {
    return json({ error: "Invalid request." }, 400);
  }
}

export function asString(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length > max) return null;
  return trimmed;
}

export function asId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (!/^[0-9a-f-]{36}$/i.test(value)) return null;
  return value;
}

export function asTickTickId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(trimmed)) return null;
  return trimmed;
}

export function asTarget(value: unknown): number | null | undefined {
  if (value === null || value === "open") return null;
  if (typeof value === "number" && Number.isInteger(value) && value >= 5 && value <= 180) return value;
  return undefined;
}

export function asIso(value: unknown): Date | null {
  if (typeof value !== "string") return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

export function asSteps(value: unknown): number | null | undefined {
  if (value === null || value === "") return null;
  if (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 200_000) return value;
  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number(value.trim());
    if (parsed >= 0 && parsed <= 200_000) return parsed;
  }
  return undefined;
}

export function fail(error: unknown, message: string): Response {
  unstable_rethrow(error);
  console.error(message, error instanceof Error ? error.message : "error");
  return json({ error: message }, 500);
}
