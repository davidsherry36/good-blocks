import { updateBlockSteps } from "@/lib/server/data";
import { asId, asSteps, fail, json, ownerKey, readJson, rejectCrossSite, requireViewer } from "@/lib/server/guard";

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
    const steps = asSteps(body.steps);
    if (steps === undefined) return json({ error: "Enter a step count." }, 400);
    const result = await updateBlockSteps(ownerKey(viewer), blockId, steps);
    if (result === "missing") return json({ error: "That block could not be found." }, 404);
    return json({ ok: true, steps });
  } catch (error) {
    return fail(error, "Could not save those steps.");
  }
}
