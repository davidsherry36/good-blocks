import { clearSessionCookie, destroySession, readCookie, SESSION_COOKIE } from "@/lib/server/auth";
import { fail, json, rejectCrossSite } from "@/lib/server/guard";

export async function POST(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    await destroySession(readCookie(request, SESSION_COOKIE));
    return json({ ok: true }, 200, { "set-cookie": clearSessionCookie(request) });
  } catch (error) {
    return fail(error, "Could not sign out.");
  }
}
