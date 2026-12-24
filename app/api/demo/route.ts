import { ensureSeed } from "@/lib/server/data";
import { clearDemo, loadDemo } from "@/lib/server/demo";
import { fail, json, ownerKey, readJson, rejectCrossSite, requireViewer } from "@/lib/server/guard";

function validTimeZone(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 80) return null;
  try {
    Intl.DateTimeFormat("en-US", { timeZone: value });
    return value;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const body = await readJson(request);
    if (body instanceof Response) return body;
    const owner = ownerKey(viewer);
    await ensureSeed(owner);
    if (body.action === "clear") {
      await clearDemo(owner);
      return json({ ok: true });
    }
    if (body.action === "load") {
      const timeZone = validTimeZone(body.timeZone) ?? "UTC";
      await loadDemo(owner, timeZone);
      return json({ ok: true });
    }
    return json({ error: "Unknown sample action." }, 400);
  } catch (error) {
    return fail(error, "Could not update the sample blocks.");
  }
}
