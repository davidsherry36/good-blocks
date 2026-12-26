import {
  saveTickTickConnection,
  ticktickEnvToken,
  ticktickOAuthReady,
  validateTickTickToken,
} from "@/lib/server/ticktick";
import { asString, fail, json, ownerKey, readJson, rejectCrossSite, requireViewer } from "@/lib/server/guard";

export async function POST(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const body = await readJson(request);
    if (body instanceof Response) return body;
    const owner = ownerKey(viewer);

    if (body.mock === true) {
      await saveTickTickConnection(owner, "mock", "mock");
      return json({ ok: true, source: "mock" });
    }

    if (body.useEnv === true) {
      if (!viewer.isOwner) return json({ error: "Only the owner can use the saved TickTick token." }, 403);
      const token = ticktickEnvToken();
      if (!token) return json({ error: "No TickTick token is saved in app secrets yet." }, 400);
      if (!(await validateTickTickToken(token))) return json({ error: "That TickTick token could not open your tasks." }, 400);
      await saveTickTickConnection(owner, token, "env");
      return json({ ok: true, source: "env" });
    }

    const token = asString(body.token ?? "", 800);
    if (!token) return json({ error: "Paste a TickTick API token." }, 400);
    if (token === "mock") {
      await saveTickTickConnection(owner, "mock", "mock");
      return json({ ok: true, source: "mock" });
    }
    if (!(await validateTickTickToken(token))) return json({ error: "That TickTick token could not open your tasks." }, 400);
    await saveTickTickConnection(owner, token, "token");
    return json({ ok: true, source: "token", oauthAvailable: ticktickOAuthReady() });
  } catch (error) {
    return fail(error, "Could not connect TickTick.");
  }
}
