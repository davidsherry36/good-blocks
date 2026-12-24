import { saveWeekReflection } from "@/lib/server/data";
import { asString, fail, json, ownerKey, readJson, rejectCrossSite, requireViewer } from "@/lib/server/guard";

export async function PUT(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const body = await readJson(request);
    if (body instanceof Response) return body;
    const weekStart = asString(body.weekStart ?? "", 10);
    const note = asString(body.note ?? "", 280);
    if (!weekStart || !/^\d{4}-\d{2}-\d{2}$/.test(weekStart) || note === null) {
      return json({ error: "Write a short reflection for this week." }, 400);
    }
    await saveWeekReflection(ownerKey(viewer), weekStart, note);
    return json({ ok: true });
  } catch (error) {
    return fail(error, "Could not save that reflection.");
  }
}
