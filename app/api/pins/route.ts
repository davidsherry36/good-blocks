import { savePins } from "@/lib/server/data";
import { asId, fail, json, ownerKey, readJson, rejectCrossSite, requireViewer } from "@/lib/server/guard";

export async function PUT(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const body = await readJson(request);
    if (body instanceof Response) return body;
    if (!Array.isArray(body.activityIds)) return json({ error: "Choose the activities to pin." }, 400);
    const ids = body.activityIds.map(asId);
    if (ids.some((id) => !id)) return json({ error: "Choose the activities to pin." }, 400);
    const result = await savePins(ownerKey(viewer), ids as string[]);
    if (result === "invalid") return json({ error: "Those pins could not be saved." }, 400);
    return json({ ok: true });
  } catch (error) {
    return fail(error, "Could not save your pins.");
  }
}
