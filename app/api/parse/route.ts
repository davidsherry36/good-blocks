import { parseLogPhrase } from "@/lib/parse-log";
import { loadState } from "@/lib/server/data";
import { asString, fail, json, ownerKey, readJson, rejectCrossSite, requireViewer, viewerInitial } from "@/lib/server/guard";

export async function POST(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const body = await readJson(request);
    if (body instanceof Response) return body;
    const text = asString(body.text ?? "", 280);
    if (!text) return json({ error: "Say or type a short log." }, 400);
    const state = await loadState(ownerKey(viewer), viewer.name, viewerInitial(viewer.name));
    const parsed = parseLogPhrase(text, state.activities);
    return json({
      phrase: parsed.phrase,
      activityId: parsed.activityId,
      activityName: parsed.activityName,
      durationMinutes: parsed.durationMinutes,
      startedAt: parsed.startedAt.toISOString(),
      endedAt: parsed.endedAt.toISOString(),
      intention: parsed.intention,
      matched: parsed.matched,
    });
  } catch (error) {
    return fail(error, "Could not read that log.");
  }
}
