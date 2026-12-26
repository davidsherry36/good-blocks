import { nextCoachPick } from "@/lib/server/coach";
import { fail, json, ownerKey, readJson, rejectCrossSite, requireViewer } from "@/lib/server/guard";

export async function POST(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const body = await readJson(request);
    if (body instanceof Response) return body;
    const swap = typeof body.swap === "number" && Number.isInteger(body.swap) && body.swap >= 0 && body.swap < 40 ? body.swap : 0;
    const pick = await nextCoachPick(ownerKey(viewer), viewer, swap);
    return json({ pick });
  } catch (error) {
    return fail(error, "Could not suggest a block.");
  }
}
