import { loginAccount, normalizeEmail, normalizePassword, sessionCookie } from "@/lib/server/auth";
import { fail, json, readJson, rejectCrossSite } from "@/lib/server/guard";

export async function POST(request: Request) {
  try {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
    const body = await readJson(request);
    if (body instanceof Response) return body;
    const email = normalizeEmail(body.email);
    const password = normalizePassword(body.password);
    if (!email || !password) return json({ error: "Enter your email and password." }, 400);
    const signedIn = await loginAccount(email, password);
    if (!signedIn) return json({ error: "Email or password is incorrect." }, 401);
    return json(
      { ok: true, user: { name: signedIn.user.name, email: signedIn.user.email, isOwner: signedIn.user.isOwner } },
      200,
      { "set-cookie": sessionCookie(signedIn.token, request) },
    );
  } catch (error) {
    return fail(error, "Could not sign in.");
  }
}
