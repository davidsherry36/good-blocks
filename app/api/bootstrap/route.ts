import { loadState } from "@/lib/server/data";
import { fail, json, ownerKey, requireViewer, viewerInitial } from "@/lib/server/guard";

export async function GET(request: Request) {
  try {
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const state = await loadState(ownerKey(viewer), viewer.name, viewerInitial(viewer.name));
    return json(state);
  } catch (error) {
    return fail(error, "Could not load your blocks.");
  }
}
