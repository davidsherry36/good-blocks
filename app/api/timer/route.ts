import {
  pauseTimer,
  resumeTimer,
  setTimerIntention,
  setTimerStartedAt,
  startTimer,
  stopTimer,
} from "@/lib/server/data";
import {
  asId,
  asIso,
  asString,
  asTarget,
  asTickTickId,
  fail,
  json,
  ownerKey,
  readJson,
  rejectCrossSite,
  requireViewer,
} from "@/lib/server/guard";

export async function POST(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const body = await readJson(request);
    if (body instanceof Response) return body;
    const owner = ownerKey(viewer);
    const action = body.action;

    if (action === "start") {
      const activityId = asId(body.activityId);
      const target = asTarget(body.targetMinutes ?? null);
      const intention = asString(body.intention ?? "", 280);
      if (!activityId || target === undefined || intention === null) return json({ error: "Choose an activity to start." }, 400);
      const taskId = body.ticktickTaskId == null ? null : asTickTickId(body.ticktickTaskId);
      const projectId = body.ticktickProjectId == null ? null : asTickTickId(body.ticktickProjectId);
      const title = body.ticktickTitle == null ? null : asString(body.ticktickTitle, 180);
      if (body.ticktickTaskId != null && (!taskId || !projectId || !title)) {
        return json({ error: "That TickTick task could not be linked." }, 400);
      }
      const result = await startTimer(
        owner,
        activityId,
        target,
        intention,
        taskId && projectId && title ? { taskId, projectId, title } : null,
      );
      if (result === "missing") return json({ error: "That activity is not available." }, 404);
      if (result === "busy") return json({ error: "A block is already timing.", code: "timer_active" }, 409);
      return json({ ok: true });
    }

    if (action === "pause") {
      await pauseTimer(owner);
      return json({ ok: true });
    }
    if (action === "resume") {
      await resumeTimer(owner);
      return json({ ok: true });
    }
    if (action === "intention") {
      const intention = asString(body.intention ?? "", 280);
      if (intention === null) return json({ error: "That intention is too long." }, 400);
      await setTimerIntention(owner, intention);
      return json({ ok: true });
    }
    if (action === "startedAt") {
      const startedAt = asIso(body.startedAt);
      if (!startedAt) return json({ error: "Check the start time." }, 400);
      const result = await setTimerStartedAt(owner, startedAt);
      if (result === "missing") return json({ error: "No block is timing." }, 404);
      if (result === "invalid") return json({ error: "Start time needs to be earlier, and within the last day." }, 400);
      return json({ ok: true });
    }
    if (action === "stop" || action === "discard") {
      const startedAt = body.startedAt == null ? undefined : asIso(body.startedAt);
      const endedAt = body.endedAt == null ? undefined : asIso(body.endedAt);
      const intention = body.intention == null ? undefined : asString(body.intention, 280);
      if (body.startedAt != null && !startedAt) return json({ error: "Check the start time." }, 400);
      if (body.endedAt != null && !endedAt) return json({ error: "Check the end time." }, 400);
      if (body.intention != null && intention === null) return json({ error: "That intention is too long." }, 400);
      const stopped = await stopTimer(owner, action === "stop", {
        startedAt: startedAt ?? undefined,
        endedAt: endedAt ?? undefined,
        intention: intention ?? undefined,
      });
      if (stopped.result === "missing") return json({ error: "No block is timing." }, 404);
      if (stopped.result === "invalid") return json({ error: "End time needs to be after start time." }, 400);
      return json({
        ok: true,
        result: stopped.result,
        id: stopped.blockId,
        slug: stopped.slug,
        activityName: stopped.activityName,
      });
    }
    return json({ error: "Unknown timer action." }, 400);
  } catch (error) {
    if (error instanceof Error && error.message === "log full") {
      return json({ error: "This log is full." }, 400);
    }
    return fail(error, "Could not update the timer.");
  }
}
