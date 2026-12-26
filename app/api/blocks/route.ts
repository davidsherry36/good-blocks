import { createManualBlock } from "@/lib/server/data";
import {
  asId,
  asIso,
  asString,
  fail,
  json,
  ownerKey,
  readJson,
  rejectCrossSite,
  requireViewer,
} from "@/lib/server/guard";

function validSpan(start: Date, end: Date): string | null {
  const now = Date.now();
  if (start.getTime() > now + 5 * 60_000) return "That start time is still ahead.";
  if (end.getTime() > now + 5 * 60_000) return "That end time is still ahead.";
  const duration = end.getTime() - start.getTime();
  if (duration < 60_000) return "A block needs at least a minute.";
  if (duration > 12 * 60 * 60_000) return "That block runs longer than 12 hours.";
  return null;
}

export async function POST(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const body = await readJson(request);
    if (body instanceof Response) return body;
    const oneOffName = body.oneOffName == null ? null : asString(body.oneOffName, 60);
    const activityId = oneOffName ? "one-off" : asId(body.activityId);
    const startedAt = asIso(body.startedAt);
    const endedAt = asIso(body.endedAt);
    const intention = asString(body.intention ?? "", 280);
    if (!activityId || !startedAt || !endedAt || intention === null || (body.oneOffName != null && !oneOffName)) {
      return json({ error: "Check the block details." }, 400);
    }
    const spanError = validSpan(startedAt, endedAt);
    if (spanError) return json({ error: spanError }, 400);
    const created = await createManualBlock(ownerKey(viewer), {
      activityId: oneOffName ? "" : activityId,
      startedAt,
      endedAt,
      intention,
      oneOffName,
    });
    if (created.result === "missing") return json({ error: "That activity is not available." }, 404);
    if (created.result === "full") return json({ error: "This log is full." }, 400);
    return json({ ok: true, id: created.id, slug: created.slug, activityName: created.activityName });
  } catch (error) {
    return fail(error, "Could not save that block.");
  }
}
