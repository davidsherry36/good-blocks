import { clearTickTickConnection } from "@/lib/server/ticktick";
import { fail, json, ownerKey, rejectCrossSite, requireViewer } from "@/lib/server/guard";

export async function POST(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    await clearTickTickConnection(ownerKey(viewer));
    return json({ ok: true });
  } catch (error) {
    return fail(error, "Could not disconnect TickTick.");
  }
}
