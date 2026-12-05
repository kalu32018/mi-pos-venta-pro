import sql, { getAuthUser } from "@/app/api/utils/sql";
import { createHash, timingSafeEqual } from "crypto";

function safeCompareSecret(input: string, expected: string): boolean {
  const hashA = createHash("sha256").update(input).digest();
  const hashB = createHash("sha256").update(expected).digest();
  return timingSafeEqual(hashA, hashB);
}

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return Response.json(
        { authenticated: false, isSuperAdmin: false, canActivate: false },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    const adminEmailEnv = (process.env.SUPERADMIN_EMAIL || "")
      .trim()
      .toLowerCase();
    const hasSetupKey = Boolean(
      (process.env.SUPERADMIN_SETUP_KEY || "").trim()
    );

    const isSuperAdmin = user.role === "superadmin";
    const emailMatches =
      Boolean(adminEmailEnv) &&
      user.email.trim().toLowerCase() === adminEmailEnv;

    return Response.json(
      {
        authenticated: true,
        isSuperAdmin,
        canActivate: !isSuperAdmin && emailMatches && hasSetupKey,
        secretsConfigured: Boolean(adminEmailEnv) && hasSetupKey,
        user: {
          id: user.numericId,
          email: user.email,
          name: user.name,
          businessName: user.businessName,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Error en GET /api/admin/activate:", error);
    return Response.json({ error: "Error interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return Response.json({ error: "No autenticado." }, { status: 401 });
    }

    const adminEmailEnv = (process.env.SUPERADMIN_EMAIL || "")
      .trim()
      .toLowerCase();
    const setupKeyEnv = (process.env.SUPERADMIN_SETUP_KEY || "").trim();

    if (!adminEmailEnv || !setupKeyEnv) {
      return Response.json(
        {
          error:
            "Faltan los Secrets SUPERADMIN_EMAIL o SUPERADMIN_SETUP_KEY en el servidor.",
        },
        { status: 503 }
      );
    }

    if (user.email.trim().toLowerCase() !== adminEmailEnv) {
      return Response.json(
        { error: "Acceso denegado. Esta cuenta no está autorizada." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const setupKey =
      typeof body?.setupKey === "string" ? body.setupKey.trim() : "";

    if (!setupKey || !safeCompareSecret(setupKey, setupKeyEnv)) {
      return Response.json(
        { error: "Clave maestra incorrecta." },
        { status: 403 }
      );
    }

    await sql`
      UPDATE app_users
      SET role = 'superadmin', account_status = 'active'
      WHERE id = ${user.numericId}
    `;

    return Response.json({
      ok: true,
      message: "Rol Super Administrador activado correctamente.",
    });
  } catch (error) {
    console.error("Error en POST /api/admin/activate:", error);
    return Response.json(
      { error: "No se pudo completar la activación." },
      { status: 500 }
    );
  }
}