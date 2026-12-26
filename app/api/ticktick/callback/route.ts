import { exchangeTickTickCode, saveTickTickConnection, takeOAuthState } from "@/lib/server/ticktick";
import { fail } from "@/lib/server/guard";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const code = url.searchParams.get("code")?.trim() ?? "";
    const state = url.searchParams.get("state")?.trim() ?? "";
    const home = new URL("/", request.url);
    if (!code || !state) {
      home.searchParams.set("ticktick", "missing");
      return Response.redirect(home, 302);
    }
    const owner = await takeOAuthState(state);
    if (!owner) {
      home.searchParams.set("ticktick", "expired");
      return Response.redirect(home, 302);
    }
    const tokens = await exchangeTickTickCode(request, code);
    await saveTickTickConnection(owner, tokens.accessToken, "oauth", tokens.refreshToken);
    home.searchParams.set("ticktick", "connected");
    return Response.redirect(home, 302);
  } catch (error) {
    return fail(error, "Could not finish TickTick.");
  }
}
