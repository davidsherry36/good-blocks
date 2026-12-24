import { requireViewer, fail, json } from "@/lib/server/guard";

export async function GET(request: Request) {
  try {
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    return json({
      name: viewer.name,
      email: viewer.email,
      isOwner: viewer.isOwner,
      autoTrackWalkSteps: viewer.autoTrackWalkSteps,
      hasApiToken: viewer.hasApiToken,
    });
  } catch (error) {
    return fail(error, "Could not load your account.");
  }
}
