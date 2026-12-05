import sql from "@/app/api/utils/sql";
import { createHash } from "crypto";
import { cookies } from "next/headers";

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function parseCookieToken(cookieHeader: string, name: string): string | null {
  if (!cookieHeader) return null;
  const regex = new RegExp(`(?:^|;\\s*)${name}=([^;]+)`);
  const match = cookieHeader.match(regex);
  return match?.[1] ? decodeURIComponent(match[1].trim()) : null;
}

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("authorization") || "";
    const cookieHeader = request.headers.get("cookie") || "";

    const tokens = new Set<string>();
    const bearer = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (bearer) tokens.add(bearer);

    const posCookie = parseCookieToken(cookieHeader, "pos_session");
    if (posCookie) tokens.add(posCookie);

    const appCookie = parseCookieToken(cookieHeader, "app_session_token");
    if (appCookie) tokens.add(appCookie);

    for (const token of tokens) {
      await sql`DELETE FROM auth_sessions WHERE token = ${hashToken(token)}`;
    }

    try {
      const cookieStore = await cookies();
      cookieStore.set("pos_session", "", {
        httpOnly: false,
        secure: true,
        sameSite: "none",
        maxAge: 0,
        path: "/",
      });
      cookieStore.set("app_session_token", "", {
        httpOnly: false,
        secure: true,
        sameSite: "none",
        maxAge: 0,
        path: "/",
      });
    } catch {}

    return Response.json({ ok: true });
  } catch (error) {
    console.error("Error en logout:", error);
    return Response.json({ ok: true });
  }
}