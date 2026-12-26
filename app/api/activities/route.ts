import { addActivity, archiveActivity, updateActivityLook } from "@/lib/server/data";
import { asId, asString, fail, json, ownerKey, readJson, rejectCrossSite, requireViewer } from "@/lib/server/guard";
import type { CategoryId } from "@/lib/types";

const CATEGORIES = new Set(["body", "people", "craft", "wealth"]);

export async function POST(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const body = await readJson(request);
    if (body instanceof Response) return body;
    const name = asString(body.name ?? "", 60);
    const category = typeof body.category === "string" && CATEGORIES.has(body.category) ? (body.category as CategoryId) : null;
    if (!name || !category) return json({ error: "Add a name and a category." }, 400);
    const stoneId = typeof body.stoneId === "string" ? body.stoneId : null;
    const result = await addActivity(ownerKey(viewer), name, category, stoneId);
    if (result.result === "duplicate") return json({ error: "That activity is already on the list.", id: result.id }, 409);
    if (result.result === "full") return json({ error: "You can add up to 30 activities of your own." }, 400);
    return json({ ok: true, id: result.id });
  } catch (error) {
    return fail(error, "Could not add that activity.");
  }
}

export async function PATCH(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const body = await readJson(request);
    if (body instanceof Response) return body;
    const id = asId(body.id);
    const shape = asString(body.shape ?? "", 24);
    const color = asString(body.color ?? "", 7);
    if (!id || !shape || !color) return json({ error: "Choose a carved stone." }, 400);
    const result = await updateActivityLook(ownerKey(viewer), id, shape, color);
    if (result === "invalid") return json({ error: "Choose one of the carved stones." }, 400);
    if (result === "missing") return json({ error: "That activity could not be found." }, 404);
    return json({ ok: true });
  } catch (error) {
    return fail(error, "Could not update that block.");
  }
}

export async function DELETE(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const url = new URL(request.url);
    const id = asId(url.searchParams.get("id"));
    if (!id) return json({ error: "That activity could not be found." }, 404);
    const result = await archiveActivity(ownerKey(viewer), id);
    if (result === "missing") return json({ error: "Only an activity you added can be removed, and not while it is timing." }, 400);
    return json({ ok: true });
  } catch (error) {
    return fail(error, "Could not remove that activity.");
  }
}
