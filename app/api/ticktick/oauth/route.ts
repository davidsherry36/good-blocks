import { randomBytes } from "node:crypto";
import { rememberOAuthState, ticktickAuthorizeUrl, ticktickOAuthReady } from "@/lib/server/ticktick";
import { fail, json, ownerKey, requireViewer } from "@/lib/server/guard";

export async function GET(request: Request) {
  try {
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    if (!ticktickOAuthReady()) return json({ error: "TickTick OAuth is not set up yet." }, 400);
    const state = randomBytes(16).toString("hex");
    await rememberOAuthState(ownerKey(viewer), state);
    return Response.redirect(ticktickAuthorizeUrl(request, state), 302);
  } catch (error) {
    return fail(error, "Could not start TickTick.");
  }
}
