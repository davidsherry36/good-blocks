import {
  addMegaMilestone,
  createMegaStone,
  listMegaBoard,
  logMegaSession,
  promoteMegaStone,
  sealMegaStone,
  startMegaChip,
  startQuickChip,
  toggleMegaMilestone,
} from "@/lib/server/mega";
import { asId, asString, fail, json, ownerKey, readJson, rejectCrossSite, requireViewer } from "@/lib/server/guard";
import type { MegaKind } from "@/lib/mega";

export async function GET(request: Request) {
  try {
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    return json(await listMegaBoard(ownerKey(viewer)));
  } catch (error) {
    return fail(error, "Could not load Mega Stones.");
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
    const action = typeof body.action === "string" ? body.action : "create";

    if (action === "create") {
      const title = asString(body.title ?? "", 80);
      const kind = body.kind === "community" || body.kind === "creative" ? (body.kind as MegaKind) : null;
      const horizon = asString(body.horizon ?? "", 40) ?? "";
      const aim = asString(body.aim ?? "", 160) ?? "";
      const targetDate = typeof body.targetDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.targetDate) ? body.targetDate : null;
      if (!title || !kind) return json({ error: "Add a title and choose Creative or Community." }, 400);
      const id = await createMegaStone(owner, { title, kind, horizon, targetDate, aim });
      return json({ ok: true, id, board: await listMegaBoard(owner) });
    }

    if (action === "chip-quick") {
      const note = asString(body.note ?? "", 140) ?? "";
      const result = await startQuickChip(owner, note);
      if (result === "missing") return json({ error: "A carving session could not start." }, 404);
      if (result === "busy") return json({ error: "A block is already timing.", code: "timer_active" }, 409);
      return json({ ok: true });
    }

    const id = asId(body.id);
    if (!id) return json({ error: "That Mega Stone could not be found." }, 404);

    if (action === "promote") {
      const result = await promoteMegaStone(owner, id);
      if (result === "missing") return json({ error: "That idea could not be promoted." }, 404);
      return json({ ok: true, board: await listMegaBoard(owner) });
    }
    if (action === "seal") {
      const result = await sealMegaStone(owner, id);
      if (result === "missing") return json({ error: "That Mega Stone could not be sealed." }, 404);
      return json({ ok: true, board: await listMegaBoard(owner) });
    }
    if (action === "milestone") {
      const title = asString(body.title ?? "", 80);
      if (!title) return json({ error: "Add a milestone." }, 400);
      const result = await addMegaMilestone(owner, id, title);
      if (result === "missing") return json({ error: "That Mega Stone could not take a milestone." }, 404);
      return json({ ok: true, board: await listMegaBoard(owner) });
    }
    if (action === "toggle") {
      const milestoneId = asId(body.milestoneId);
      if (!milestoneId) return json({ error: "That milestone could not be found." }, 404);
      const result = await toggleMegaMilestone(owner, milestoneId);
      if (result === "missing") return json({ error: "That milestone could not be found." }, 404);
      return json({ ok: true, board: await listMegaBoard(owner) });
    }
    if (action === "session") {
      const minutes = typeof body.minutes === "number" ? Math.round(body.minutes) : Number(body.minutes);
      const note = asString(body.note ?? "", 140) ?? "";
      if (!Number.isFinite(minutes) || minutes < 1 || minutes > 240) return json({ error: "Log between 1 and 240 minutes." }, 400);
      const result = await logMegaSession(owner, id, minutes, note);
      if (result === "full") return json({ error: "The log is full." }, 400);
      if (result === "missing") return json({ error: "That session could not be logged." }, 404);
      return json({ ok: true, board: await listMegaBoard(owner) });
    }
    if (action === "chip") {
      const result = await startMegaChip(owner, id);
      if (result === "missing") return json({ error: "That Mega Stone could not start." }, 404);
      if (result === "busy") return json({ error: "A block is already timing.", code: "timer_active" }, 409);
      return json({ ok: true });
    }
    return json({ error: "That Mega Stone action is not available." }, 400);
  } catch (error) {
    return fail(error, "Could not update that Mega Stone.");
  }
}
