import { answerCoachAsk } from "@/lib/server/coach";
import { asString, fail, json, ownerKey, readJson, rejectCrossSite, requireViewer } from "@/lib/server/guard";

export async function POST(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const body = await readJson(request);
    if (body instanceof Response) return body;
    const text = asString(body.text ?? "", 240);
    if (!text) return json({ error: "Say or type a block, or ask what fits." }, 400);
    const timeZone = asString(body.timeZone ?? "", 80) ?? undefined;
    return json(await answerCoachAsk(ownerKey(viewer), viewer, text, timeZone || undefined));
  } catch (error) {
    return fail(error, "Could not read that just now.");
  }
}
