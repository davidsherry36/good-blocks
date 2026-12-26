import { listOpenTickTickTasks } from "@/lib/server/ticktick";
import { fail, json, ownerKey, requireViewer } from "@/lib/server/guard";

export async function GET(request: Request) {
  try {
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const tasks = await listOpenTickTickTasks(ownerKey(viewer));
    return json({ tasks });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load TickTick tasks.";
    if (message.startsWith("Connect TickTick") || message.startsWith("TickTick needs")) {
      return json({ error: message }, 400);
    }
    return fail(error, "Could not load TickTick tasks.");
  }
}
