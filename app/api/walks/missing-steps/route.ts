import { listWalksMissingSteps } from "@/lib/server/data";
import { fail, json, ownerKey, requireViewer } from "@/lib/server/guard";

export async function GET(request: Request) {
  try {
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const rows = await listWalksMissingSteps(ownerKey(viewer));
    return json({
      walks: rows.map((row) => ({
        id: row.id,
        startedAt: new Date(row.started_at).toISOString(),
        endedAt: new Date(row.ended_at).toISOString(),
        activityName: row.name,
        slug: row.slug,
      })),
    });
  } catch (error) {
    return fail(error, "Could not load walks missing steps.");
  }
}
