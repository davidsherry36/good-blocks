import { markTickTickCompleted, tickTickLinkForBlock } from "@/lib/server/data";
import { completeTickTickTask } from "@/lib/server/ticktick";
import { asId, fail, json, ownerKey, readJson, rejectCrossSite, requireViewer } from "@/lib/server/guard";

export async function POST(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const body = await readJson(request);
    if (body instanceof Response) return body;
    const blockId = asId(body.blockId);
    if (!blockId) return json({ error: "That block could not be found." }, 404);
    const owner = ownerKey(viewer);
    const link = await tickTickLinkForBlock(owner, blockId);
    if (!link) return json({ error: "That block is not linked to TickTick." }, 400);
    if (link.completed) return json({ ok: true, already: true });
    await completeTickTickTask(owner, link.projectId, link.taskId);
    await markTickTickCompleted(owner, blockId);
    return json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not check that off in TickTick.";
    if (message.startsWith("Connect TickTick") || message.startsWith("TickTick")) {
      return json({ error: message }, 400);
    }
    return fail(error, "Could not check that off in TickTick.");
  }
}
