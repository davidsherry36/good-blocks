import { ticktickStatus } from "@/lib/server/ticktick";
import { fail, json, ownerKey, requireViewer } from "@/lib/server/guard";

export async function GET(request: Request) {
  try {
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    return json(await ticktickStatus(ownerKey(viewer)));
  } catch (error) {
    return fail(error, "Could not check TickTick.");
  }
}
