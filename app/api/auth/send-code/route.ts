import sql from "@/app/api/utils/sql";
import { sendEmail } from "@/app/api/utils/send-email";

const CODE_TTL_MINUTES = 5;
const RESEND_MINUTES = 1;
const MAX_RESET_ATTEMPTS_24H = 2;
const DAILY_EMAIL_LIMIT = Number(process.env.BREVO_DAILY_LIMIT) || 300;
const APP_TIMEZONE = "America/La_Paz";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

function generateCode(length: number): string {
  let code = "";
  for (let i = 0; i < length; i++) {
    code += Math.floor(Math.random() * 10).toString();
  }
  return code;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function buildEmailHtml(
  code: string,
  minutes: number,
  purpose: "register" | "reset" | "signin"
): string {
  const isReset = purpose === "reset";
  const digitCount = code.length;
  const title = isReset
    ? "Recuperación de contraseña"
    : "Tu código de verificación";
  const subtitle = isReset
    ? `Usa el siguiente código de ${digitCount} dígitos para restablecer tu contraseña en KaluPOS. Expira en ${minutes} minutos.`
    : `Usa el siguiente código de ${digitCount} dígitos para confirmar tu cuenta en KaluPOS. Expira en ${minutes} minutos.`;

  return `
  <div style="background-color:#000000;padding:40px 20px;font-family:Arial,Helvetica,sans-serif;">
    <div style="max-width:500px;margin:0 auto;background:#0e1216;border:1px solid rgba(34,197,94,0.45);border-radius:22px;padding:38px 30px;text-align:center;">
      <p style="color:#ffffff;font-size:13px;font-weight:800;letter-spacing:3px;text-transform:uppercase;margin:0 0 10px 0;">
        KALUPOS
      </p>
      <h1 style="color:#ffffff;font-size:24px;margin:0 0 12px 0;">${title}</h1>
      <p style="color:#cbd5e1;font-size:14px;line-height:1.5;margin:0 0 28px 0;">
        ${subtitle}
      </p>
      <div style="letter-spacing:${
        digitCount === 8 ? "8px" : "12px"
      };font-size:${
    digitCount === 8 ? "28px" : "36px"
  };font-weight:800;color:#ffffff;background:rgba(22,163,74,0.22);border:1px solid #4ade80;border-radius:14px;padding:18px 10px;font-family:monospace;">
        ${code}
      </div>
      <p style="color:#94a3b8;font-size:12px;margin:28px 0 0 0;">
        Si no solicitaste este código, puedes ignorar este mensaje con tranquilidad.
      </p>
    </div>
  </div>`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    const purpose: "register" | "reset" | "signin" =
      body?.purpose === "register"
        ? "register"
        : body?.purpose === "reset"
        ? "reset"
        : "signin";

    if (!isValidEmail(email)) {
      return Response.json(
        { error: "Escribe un correo electrónico válido." },
        { status: 400, headers: corsHeaders }
      );
    }

    // Asegurar compatibilidad para códigos de 8 dígitos y control de intentos
    try {
      await sql`ALTER TABLE email_codes ALTER COLUMN code TYPE VARCHAR(16)`;
    } catch {}
    try {
      await sql`ALTER TABLE email_codes ADD COLUMN IF NOT EXISTS failed_attempts INTEGER DEFAULT 0`;
    } catch {}
    try {
      await sql`ALTER TABLE app_users ADD COLUMN IF NOT EXISTS account_status TEXT DEFAULT 'active'`;
    } catch {}

    const existingUsers = await sql`
      SELECT id, COALESCE(account_status, 'active') AS account_status
      FROM app_users
      WHERE LOWER(email) = ${email}
      LIMIT 1
    `;
    const existingUser = existingUsers[0] || null;
    const userExists = Boolean(existingUser);

    if ((purpose === "signin" || purpose === "reset") && !userExists) {
      return Response.json(
        {
          error:
            "Este correo no está registrado. Verifica tu correo o crea una cuenta nueva.",
          code: "USER_NOT_FOUND",
        },
        { status: 404, headers: corsHeaders }
      );
    }

    // 1. BLOQUEAR CUENTAS SUSPENDIDAS EN RECUPERACIÓN O ACCESO
    if (
      existingUser &&
      String(existingUser.account_status).toLowerCase() === "suspended"
    ) {
      return Response.json(
        {
          error:
            "Esta cuenta se encuentra suspendida y no puede recuperar su contraseña ni iniciar sesión. Contacta con soporte de KaluPOS.",
          code: "ACCOUNT_SUSPENDED",
        },
        { status: 403, headers: corsHeaders }
      );
    }

    if (purpose === "register" && userExists) {
      return Response.json(
        {
          error:
            "Este correo ya tiene una cuenta registrada. Haz clic en 'Iniciar sesión aquí'.",
          code: "USER_ALREADY_EXISTS",
        },
        { status: 409, headers: corsHeaders }
      );
    }

    // 2. LÍMITE ESTRICTO: MÁXIMO 2 INTENTOS DE RECUPERACIÓN CADA 24 HORAS
    if (purpose === "reset") {
      const resetRows = await sql`
        SELECT COUNT(*)::int AS total
        FROM email_codes
        WHERE LOWER(email) = ${email}
          AND purpose = 'reset'
          AND created_at > NOW() - INTERVAL '24 hours'
      `;
      const attemptsLast24h = Number(resetRows[0]?.total || 0);
      if (attemptsLast24h >= MAX_RESET_ATTEMPTS_24H) {
        return Response.json(
          {
            error:
              "Has alcanzado el límite de 2 intentos de recuperación de contraseña por día. Por favor, espera 24 horas para intentarlo nuevamente.",
            code: "RESET_DAILY_LIMIT",
          },
          { status: 429, headers: corsHeaders }
        );
      }
    }

    // 3. LÍMITE ANTI-SPAM: 1 CÓDIGO POR MINUTO POR CORREO
    const recent = await sql`
      SELECT created_at FROM email_codes
      WHERE LOWER(email) = ${email} AND created_at > NOW() - INTERVAL '1 minute'
      LIMIT 1
    `;
    if (recent.length > 0) {
      return Response.json(
        { error: "Espera un minuto antes de solicitar otro código." },
        { status: 429, headers: corsHeaders }
      );
    }

    // 4. CONTROL GLOBAL DE CUPO DIARIO DE CORREOS (300 AL DÍA ENTRE REGISTROS + RECUPERACIONES)
    const dailyRows = await sql`
      SELECT COUNT(*)::int AS total
      FROM email_codes
      WHERE TO_CHAR(created_at::timestamptz AT TIME ZONE ${APP_TIMEZONE}, 'YYYY-MM-DD')
          = TO_CHAR(NOW() AT TIME ZONE ${APP_TIMEZONE}, 'YYYY-MM-DD')
    `;
    const sentToday = Number(dailyRows[0]?.total || 0);
    if (sentToday >= DAILY_EMAIL_LIMIT) {
      return Response.json(
        {
          error:
            "En este momento tenemos varios usuarios en espera por alta demanda. Por favor, intenta nuevamente mañana temprano.",
          code: "DAILY_QUOTA_REACHED",
        },
        { status: 429, headers: corsHeaders }
      );
    }

    const codeLength = purpose === "reset" ? 8 : 6;
    const code = generateCode(codeLength);
    const expiresAt = new Date(Date.now() + CODE_TTL_MINUTES * 60 * 1000);
    const registerToken =
      purpose === "register" || purpose === "reset"
        ? `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`
        : null;

    const inserted = await sql`
      INSERT INTO email_codes (email, code, purpose, register_token, expires_at)
      VALUES (${email}, ${code}, ${purpose}, ${registerToken}, ${expiresAt.toISOString()})
      RETURNING id
    `;
    const insertedId = inserted[0]?.id;

    const subject =
      purpose === "reset"
        ? "Código de recuperación de contraseña — KaluPOS"
        : "Tu código de verificación — KaluPOS";

    try {
      await sendEmail({
        to: email,
        subject,
        html: buildEmailHtml(code, CODE_TTL_MINUTES, purpose),
        text: `Tu código de verificación de ${codeLength} dígitos para KaluPOS es: ${code}. Expira en ${CODE_TTL_MINUTES} minutos.`,
      });
    } catch (emailError) {
      // Si falla el envío, borrar el registro para no consumir intentos ni cupo diario
      if (insertedId) {
        try {
          await sql`DELETE FROM email_codes WHERE id = ${insertedId}`;
        } catch {}
      }
      console.error("Error enviando el correo:", emailError);
      return Response.json(
        {
          error:
            "En este momento no pudimos enviar el correo por alta demanda. Por favor, intenta nuevamente más tarde o mañana temprano.",
        },
        { status: 502, headers: corsHeaders }
      );
    }

    return Response.json(
      {
        ok: true,
        codeLength,
        expiresInMinutes: CODE_TTL_MINUTES,
        resendInSeconds: RESEND_MINUTES * 60,
        registerToken,
      },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error("Error en send-code:", error);
    const detail = error instanceof Error ? error.message : String(error);
    return Response.json(
      { error: `Error del servidor: ${detail}` },
      { status: 500, headers: corsHeaders }
    );
  }
}