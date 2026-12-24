import { issueApiToken, setAutoTrackWalkSteps } from "@/lib/server/auth";
import { fail, json, ownerKey, readJson, rejectCrossSite, requireViewer } from "@/lib/server/guard";

export async function PATCH(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const body = await readJson(request);
    if (body instanceof Response) return body;
    if (typeof body.autoTrackWalkSteps === "boolean") {
      await setAutoTrackWalkSteps(ownerKey(viewer), body.autoTrackWalkSteps);
    }
    let apiToken: string | undefined;
    if (body.issueApiToken === true) {
      apiToken = await issueApiToken(ownerKey(viewer));
    }
    return json({
      ok: true,
      autoTrackWalkSteps: typeof body.autoTrackWalkSteps === "boolean" ? body.autoTrackWalkSteps : viewer.autoTrackWalkSteps,
      apiToken,
    });
  } catch (error) {
    return fail(error, "Could not save those settings.");
  }
}
