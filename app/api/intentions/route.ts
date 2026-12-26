import { listIntentions, saveIntentions } from "@/lib/server/data";
import { asId, asString, fail, json, ownerKey, readJson, rejectCrossSite, requireViewer } from "@/lib/server/guard";

export async function GET(request: Request) {
  try {
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const day = new URL(request.url).searchParams.get("day") ?? "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return json({ error: "Check today's intentions." }, 400);
    return json({ intentions: await listIntentions(ownerKey(viewer), day), day });
  } catch (error) {
    return fail(error, "Could not load today's intentions.");
  }
}

export async function PUT(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const body = await readJson(request);
    if (body instanceof Response) return body;
    const day = asString(body.day ?? "", 10);
    if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !Array.isArray(body.activityIds)) {
      return json({ error: "Check today's intentions." }, 400);
    }
    const activityIds = body.activityIds.map((value) => asId(value)).filter((value): value is string => Boolean(value));
    const owner = ownerKey(viewer);
    await saveIntentions(owner, day, activityIds);
    return json({ ok: true, intentions: await listIntentions(owner, day) });
  } catch (error) {
    return fail(error, "Could not save today's intentions.");
  }
}
