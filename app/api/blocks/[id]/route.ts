import { deleteBlock, updateBlock, updateBlockSteps } from "@/lib/server/data";
import {
  asId,
  asIso,
  asSteps,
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

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const { id } = await context.params;
    const blockId = asId(id);
    if (!blockId) return json({ error: "That block could not be found." }, 404);
    const body = await readJson(request);
    if (body instanceof Response) return body;
    const owner = ownerKey(viewer);

    if (body.activityId == null && body.startedAt == null && body.endedAt == null && body.intention == null && body.steps !== undefined) {
      const steps = asSteps(body.steps);
      if (steps === undefined) return json({ error: "Enter a step count." }, 400);
      const result = await updateBlockSteps(owner, blockId, steps);
      if (result === "missing") return json({ error: "That block could not be found." }, 404);
      return json({ ok: true, steps });
    }

    const activityId = asId(body.activityId);
    const startedAt = asIso(body.startedAt);
    const endedAt = asIso(body.endedAt);
    const intention = asString(body.intention ?? "", 280);
    const steps = body.steps === undefined ? undefined : asSteps(body.steps);
    if (!activityId || !startedAt || !endedAt || intention === null || (body.steps !== undefined && steps === undefined)) {
      return json({ error: "Check the block details." }, 400);
    }
    const spanError = validSpan(startedAt, endedAt);
    if (spanError) return json({ error: spanError }, 400);
    const result = await updateBlock(owner, blockId, { activityId, startedAt, endedAt, intention, steps });
    if (result === "missing") return json({ error: "That block could not be found." }, 404);
    return json({ ok: true });
  } catch (error) {
    return fail(error, "Could not update that block.");
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const { id } = await context.params;
    const blockId = asId(id);
    if (!blockId) return json({ error: "That block could not be found." }, 404);
    const removed = await deleteBlock(ownerKey(viewer), blockId);
    if (!removed) return json({ error: "That block could not be found." }, 404);
    return json({ ok: true });
  } catch (error) {
    return fail(error, "Could not remove that block.");
  }
}
