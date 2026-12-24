import {
  pauseTimer,
  resumeTimer,
  setTimerIntention,
  startTimer,
  stopTimer,
} from "@/lib/server/data";
import {
  asId,
  asString,
  asTarget,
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
      const result = await startTimer(owner, activityId, target, intention);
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
    if (action === "stop" || action === "discard") {
      const result = await stopTimer(owner, action === "stop");
      if (result === "missing") return json({ error: "No block is timing." }, 404);
      return json({ ok: true, result });
    }
    return json({ error: "Unknown timer action." }, 400);
  } catch (error) {
    if (error instanceof Error && error.message === "log full") {
      return json({ error: "This log is full." }, 400);
    }
    return fail(error, "Could not update the timer.");
  }
}
