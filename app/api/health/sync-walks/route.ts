import { syncWalkSteps } from "@/lib/server/data";
import { asId, asIso, asSteps, fail, json, ownerKey, readJson, rejectCrossSite, requireViewer } from "@/lib/server/guard";

export async function POST(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const body = await readJson(request);
    if (body instanceof Response) return body;
    if (!Array.isArray(body.walks) || body.walks.length === 0 || body.walks.length > 50) {
      return json({ error: "Send the walks to sync." }, 400);
    }
    const walks: { id?: string; startedAt?: Date; endedAt?: Date; steps: number }[] = [];
    for (const item of body.walks) {
      if (!item || typeof item !== "object" || Array.isArray(item)) return json({ error: "Check the walk details." }, 400);
      const row = item as Record<string, unknown>;
      const steps = asSteps(row.steps);
      if (steps == null) return json({ error: "Each walk needs a step count." }, 400);
      const id = row.id == null ? undefined : asId(row.id);
      if (row.id != null && !id) return json({ error: "That walk could not be found." }, 400);
      const startedAt = row.startedAt == null ? undefined : asIso(row.startedAt);
      const endedAt = row.endedAt == null ? undefined : asIso(row.endedAt);
      if ((row.startedAt != null && !startedAt) || (row.endedAt != null && !endedAt)) {
        return json({ error: "Check the walk times." }, 400);
      }
      walks.push({ id: id ?? undefined, startedAt: startedAt ?? undefined, endedAt: endedAt ?? undefined, steps });
    }
    const result = await syncWalkSteps(ownerKey(viewer), walks);
    return json({ ok: true, ...result });
  } catch (error) {
    return fail(error, "Could not sync those walks.");
  }
}
