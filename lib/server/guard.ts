import "server-only";

import { unstable_rethrow } from "next/navigation";
import { requireIdentity, type VerifiedIdentity } from "../../cursor/identity";

const NO_STORE = { "cache-control": "private, no-store" };

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: NO_STORE });
}

export function ownerKey(identity: VerifiedIdentity): string {
  return identity.stage === "preview" ? `${identity.sub}:preview` : identity.sub;
}

export function viewerInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed[0]!.toUpperCase() : "D";
}

export async function requireViewer(request: Request): Promise<VerifiedIdentity | Response> {
  return requireIdentity(request);
}

export function rejectCrossSite(request: Request): Response | null {
  if (request.method === "GET" || request.method === "HEAD") return null;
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

export function fail(error: unknown, message: string): Response {
  unstable_rethrow(error);
  console.error(message, error instanceof Error ? error.message : "error");
  return json({ error: message }, 500);
}
