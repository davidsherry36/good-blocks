import { authenticateRequest, needsOwnerSetup } from "@/lib/server/auth";
import { fail, json } from "@/lib/server/guard";

export async function GET(request: Request) {
  try {
    const needsSetup = await needsOwnerSetup();
    const user = await authenticateRequest(request);
    return json({
      needsSetup,
      authenticated: Boolean(user),
      user: user ? { name: user.name, email: user.email, isOwner: user.isOwner } : null,
    });
  } catch (error) {
    return fail(error, "Could not check your account.");
  }
}
