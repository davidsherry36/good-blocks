import {
  createAccount,
  normalizeEmail,
  normalizeName,
  normalizePassword,
  sessionCookie,
} from "@/lib/server/auth";
import { fail, json, readJson, rejectCrossSite } from "@/lib/server/guard";

export async function POST(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const body = await readJson(request);
    if (body instanceof Response) return body;
    const email = normalizeEmail(body.email);
    const password = normalizePassword(body.password);
    if (!email || !password) return json({ error: "Enter an email and a password of at least 8 characters." }, 400);
    const created = await createAccount({
      email,
      password,
      name: normalizeName(body.name, email),
    });
    if (created === "setup") return json({ error: "Claim Good Blocks first." }, 409);
    if (created === "taken") return json({ error: "That email is already in use." }, 409);
    return json(
      { ok: true, user: { name: created.user.name, email: created.user.email, isOwner: false } },
      200,
      { "set-cookie": sessionCookie(created.token, request) },
    );
  } catch (error) {
    return fail(error, "Could not create that account.");
  }
}
