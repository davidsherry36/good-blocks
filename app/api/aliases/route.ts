import { deletePhraseAlias, listPhraseAliases, savePhraseAlias } from "@/lib/server/data";
import { asId, asString, fail, json, ownerKey, readJson, rejectCrossSite, requireViewer } from "@/lib/server/guard";

export async function GET(request: Request) {
  try {
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    return json({ aliases: await listPhraseAliases(ownerKey(viewer)) });
  } catch (error) {
    return fail(error, "Could not load your shortcuts.");
  }
}

export async function PUT(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const body = await readJson(request);
    if (body instanceof Response) return body;
    const phrase = asString(body.phrase ?? "", 40);
    const activityId = asId(body.activityId);
    if (!phrase || !activityId) return json({ error: "Choose a phrase and a Good Block." }, 400);
    const owner = ownerKey(viewer);
    const result = await savePhraseAlias(owner, phrase, activityId);
    if (result === "missing") return json({ error: "That Good Block is not available." }, 404);
    if (result === "full") return json({ error: "You can remember up to 80 shortcuts." }, 400);
    return json({ ok: true, aliases: await listPhraseAliases(owner) });
  } catch (error) {
    return fail(error, "Could not remember that shortcut.");
  }
}

export async function DELETE(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const phrase = new URL(request.url).searchParams.get("phrase") ?? "";
    if (!phrase.trim()) return json({ error: "Choose a shortcut to forget." }, 400);
    const owner = ownerKey(viewer);
    await deletePhraseAlias(owner, phrase);
    return json({ ok: true, aliases: await listPhraseAliases(owner) });
  } catch (error) {
    return fail(error, "Could not forget that shortcut.");
  }
}
