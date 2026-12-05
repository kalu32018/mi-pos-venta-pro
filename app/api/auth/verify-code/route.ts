import sql, {
  computeSubscriptionInfo,
  detectDeviceLabel,
  ensurePosSchema,
  getSaasSettings,
} from "@/app/api/utils/sql";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function safeCompareSecret(input: string, expected: string): boolean {
  const hashA = createHash("sha256").update(input).digest();
  const hashB = createHash("sha256").update(expected).digest();
  return timingSafeEqual(hashA, hashB);
}

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return timingSafeEqual(derived, keyBuf);
}

function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return "La contraseña debe tener al menos 8 caracteres.";
  }
  if (!/[A-Z]/.test(password)) {
    return "La contraseña debe incluir al menos una letra mayúscula.";
  }
  if (!/[a-z]/.test(password)) {
    return "La contraseña debe incluir al menos una letra minúscula.";
  }
  return null;
}

async function ensureAuthColumns() {
  try {
    await sql`ALTER TABLE email_codes ADD COLUMN IF NOT EXISTS failed_attempts INTEGER DEFAULT 0`;
  } catch {}
  try {
    await sql`ALTER TABLE app_users ALTER COLUMN birth_date DROP NOT NULL`;
  } catch {}
  try {
    await sql`ALTER TABLE app_users ALTER COLUMN last_name DROP NOT NULL`;
  } catch {}
}

async function createSessionForUser(
  user: { id: number | string },
  deviceLabel: string
) {
  const sessionToken = randomBytes(32).toString("hex");
  const sessionExpires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await sql`
    INSERT INTO auth_sessions (token, user_id, expires_at, device_label, active_module, last_seen_at)
    VALUES (
      ${hashToken(sessionToken)},
      ${user.id},
      ${sessionExpires.toISOString()},
      ${deviceLabel},
      'inicio',
      NOW()
    )
  `;

  const cookieStore = await cookies();
  cookieStore.set("pos_session", sessionToken, {
    httpOnly: false,
    secure: true,
    sameSite: "none",
    expires: sessionExpires,
    path: "/",
  });

  return sessionToken;
}

async function findOrCreateSuperAdminUser(adminEmail: string) {
  const existing = await sql`
    SELECT id, email, first_name, last_name, second_last_name, birth_date, business_name, business_type
    FROM app_users
    WHERE LOWER(email) = ${adminEmail}
    LIMIT 1
  `;

  if (existing.length > 0) {
    const updated = await sql`
      UPDATE app_users
      SET
        role = 'superadmin',
        account_status = 'active',
        subscription_status = 'active',
        plan_code = 'superadmin',
        plan_name = 'Maestro',
        last_active_at = NOW()
      WHERE id = ${existing[0].id}
      RETURNING id, email, first_name, last_name, second_last_name, birth_date, business_name, business_type, role
    `;
    return updated[0];
  }

  const inserted = await sql`
    INSERT INTO app_users (
      email, first_name, last_name, second_last_name, birth_date,
      business_name, business_type, role, account_status,
      subscription_status, plan_code, plan_name, max_branches, last_active_at
    )
    VALUES (
      ${adminEmail}, 'Administrador', 'KaluPOS', ${null}, ${null},
      'KaluPOS Admin', 'salteneria', 'superadmin', 'active',
      'active', 'superadmin', 'Maestro', 999, NOW()
    )
    RETURNING id, email, first_name, last_name, second_last_name, birth_date, business_name, business_type, role
  `;
  return inserted[0];
}

export async function POST(request: Request) {
  try {
    await ensurePosSchema();
    await ensureAuthColumns();

    const deviceLabel = detectDeviceLabel(request.headers.get("user-agent"));
    const body = await request.json();
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const purpose = typeof body?.purpose === "string" ? body.purpose : "signin";

    if (!isValidEmail(email)) {
      return Response.json(
        { error: "Escribe un correo electrónico válido." },
        { status: 400, headers: corsHeaders }
      );
    }

    const adminEmailEnv = (process.env.SUPERADMIN_EMAIL || "")
      .trim()
      .toLowerCase();
    const setupKeyEnv = (process.env.SUPERADMIN_SETUP_KEY || "").trim();

    // ========================================================
    // 1. ACCESO DIRECTO DE ADMINISTRADOR Y LOGIN NORMAL
    // ========================================================
    if (purpose === "admin_signin" || purpose === "signin_password") {
      const password = typeof body?.password === "string" ? body.password : "";

      if (!password) {
        return Response.json(
          { error: "Ingresa tu contraseña para continuar." },
          { status: 400, headers: corsHeaders }
        );
      }

      if (purpose === "admin_signin" && (!adminEmailEnv || !setupKeyEnv)) {
        return Response.json(
          {
            error:
              "Configura SUPERADMIN_EMAIL y SUPERADMIN_SETUP_KEY en Secrets y vuelve a publicar.",
          },
          { status: 503, headers: corsHeaders }
        );
      }

      if (adminEmailEnv && setupKeyEnv && email === adminEmailEnv) {
        if (safeCompareSecret(password.trim(), setupKeyEnv)) {
          const adminUser = await findOrCreateSuperAdminUser(adminEmailEnv);
          const sessionToken = await createSessionForUser(
            adminUser,
            deviceLabel
          );

          return Response.json(
            {
              ok: true,
              token: sessionToken,
              redirectTo: "/admin",
              user: {
                id: adminUser.id,
                email: adminUser.email,
                firstName: adminUser.first_name || "Administrador",
                lastName: adminUser.last_name || "",
                secondLastName: adminUser.second_last_name,
                birthDate: adminUser.birth_date,
                businessName: adminUser.business_name || "KaluPOS Admin",
                businessType: adminUser.business_type || "",
                role: "superadmin",
                ...computeSubscriptionInfo({ role: "superadmin" }),
              },
            },
            { headers: corsHeaders }
          );
        }

        if (purpose === "admin_signin") {
          return Response.json(
            { error: "Correo o contraseña de administrador incorrectos." },
            { status: 401, headers: corsHeaders }
          );
        }
      } else if (purpose === "admin_signin") {
        return Response.json(
          { error: "Correo o contraseña de administrador incorrectos." },
          { status: 401, headers: corsHeaders }
        );
      }

      const userRows = await sql`
        SELECT
          id, email, first_name, last_name, second_last_name, birth_date,
          business_name,
          COALESCE(business_type, '') AS business_type,
          password_hash,
          COALESCE(role, 'owner') AS role,
          COALESCE(account_status, 'active') AS account_status,
          COALESCE(subscription_status, 'trial') AS subscription_status,
          COALESCE(plan_code, 'trial') AS plan_code,
          COALESCE(plan_name, 'Prueba Gratis') AS plan_name,
          COALESCE(billing_cycle, 'monthly') AS billing_cycle,
          trial_ends_at,
          plan_expires_at,
          COALESCE(max_branches, 1) AS max_branches
        FROM app_users
        WHERE LOWER(email) = ${email}
        LIMIT 1
      `;
      const user = userRows[0];

      if (!user) {
        return Response.json(
          { error: "Correo o contraseña incorrectos." },
          { status: 401, headers: corsHeaders }
        );
      }

      if (String(user.account_status).toLowerCase() === "suspended") {
        return Response.json(
          {
            error:
              "Esta cuenta se encuentra suspendida. Contacta con soporte de KaluPOS.",
          },
          { status: 403, headers: corsHeaders }
        );
      }

      if (!user.password_hash) {
        if (adminEmailEnv && email === adminEmailEnv) {
          return Response.json(
            { error: "Correo o contraseña incorrectos." },
            { status: 401, headers: corsHeaders }
          );
        }
        return Response.json(
          {
            error:
              "Esta cuenta aún no tiene contraseña. Haz clic en '¿Te olvidaste tu contraseña?' para crear una con tu correo.",
            code: "NO_PASSWORD_SET",
          },
          { status: 400, headers: corsHeaders }
        );
      }

      if (!verifyPassword(password, String(user.password_hash))) {
        return Response.json(
          { error: "Correo o contraseña incorrectos." },
          { status: 401, headers: corsHeaders }
        );
      }

      try {
        await sql`UPDATE app_users SET last_active_at = NOW() WHERE id = ${user.id}`;
      } catch {}

      const sessionToken = await createSessionForUser(user, deviceLabel);
      const roleNormalized =
        String(user.role).toLowerCase() === "superadmin"
          ? "superadmin"
          : "owner";
      const subInfo = computeSubscriptionInfo(user);

      return Response.json(
        {
          ok: true,
          token: sessionToken,
          redirectTo: roleNormalized === "superadmin" ? "/admin" : "/",
          user: {
            id: user.id,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name || "",
            secondLastName: user.second_last_name,
            birthDate: user.birth_date,
            businessName: user.business_name || "",
            businessType: String(user.business_type || ""),
            role: roleNormalized,
            ...subInfo,
          },
        },
        { headers: corsHeaders }
      );
    }

    // ========================================================
    // VALIDACIÓN DE CÓDIGO (6 DÍGITOS REGISTRO / 8 DÍGITOS RESET)
    // ========================================================
    const code = typeof body?.code === "string" ? body.code.trim() : "";
    const registerToken =
      typeof body?.registerToken === "string" ? body.registerToken : null;

    if (purpose === "reset" || purpose === "signin") {
      const statusRows = await sql`
        SELECT COALESCE(account_status, 'active') AS account_status
        FROM app_users
        WHERE LOWER(email) = ${email}
        LIMIT 1
      `;
      if (
        statusRows[0] &&
        String(statusRows[0].account_status).toLowerCase() === "suspended"
      ) {
        return Response.json(
          {
            error:
              "Esta cuenta se encuentra suspendida y no puede recuperar su contraseña. Contacta con soporte de KaluPOS.",
          },
          { status: 403, headers: corsHeaders }
        );
      }
    }

    const expectedRegex = purpose === "reset" ? /^\d{8}$/ : /^\d{6}$/;
    if (!expectedRegex.test(code)) {
      return Response.json(
        {
          error:
            purpose === "reset"
              ? "Ingresa los 8 dígitos del código de recuperación."
              : "Ingresa los 6 dígitos del código de verificación.",
        },
        { status: 400, headers: corsHeaders }
      );
    }

    const rows = await sql`
      SELECT id, code, expires_at, register_token, COALESCE(failed_attempts, 0)::int AS failed_attempts
      FROM email_codes
      WHERE LOWER(email) = ${email} AND purpose = ${purpose} AND used = FALSE
      ORDER BY created_at DESC
      LIMIT 1
    `;

    const record = rows[0];
    if (!record) {
      return Response.json(
        { error: "No hay un código activo. Solicita uno nuevo." },
        { status: 400, headers: corsHeaders }
      );
    }

    if (new Date(record.expires_at).getTime() < Date.now()) {
      return Response.json(
        { error: "El código ha expirado. Solicita uno nuevo." },
        { status: 400, headers: corsHeaders }
      );
    }

    if (String(record.code).trim() !== code) {
      const nextFails = Number(record.failed_attempts || 0) + 1;
      if (nextFails >= 3) {
        await sql`
          UPDATE email_codes
          SET failed_attempts = ${nextFails}, used = TRUE
          WHERE id = ${record.id}
        `;
        return Response.json(
          {
            error:
              "El código fue invalidado por demasiados intentos incorrectos.",
          },
          { status: 400, headers: corsHeaders }
        );
      }
      await sql`
        UPDATE email_codes
        SET failed_attempts = ${nextFails}
        WHERE id = ${record.id}
      `;
      return Response.json(
        { error: "El código ingresado no es correcto." },
        { status: 400, headers: corsHeaders }
      );
    }

    // ========================================================
    // 2. RECUPERAR / CAMBIAR CONTRASEÑA (8 DÍGITOS)
    // ========================================================
    if (purpose === "reset") {
      if (
        registerToken &&
        record.register_token &&
        record.register_token !== registerToken
      ) {
        return Response.json(
          {
            error:
              "Sesión de recuperación no válida. Solicita un nuevo código.",
          },
          { status: 400, headers: corsHeaders }
        );
      }

      if (body?.checkOnly === true) {
        return Response.json({ ok: true }, { headers: corsHeaders });
      }

      const newPassword =
        typeof body?.newPassword === "string" ? body.newPassword : "";
      const pwdError = validatePasswordStrength(newPassword);
      if (pwdError) {
        return Response.json(
          { error: pwdError },
          { status: 400, headers: corsHeaders }
        );
      }

      const hashed = hashPassword(newPassword);
      const updated = await sql`
        UPDATE app_users
        SET password_hash = ${hashed}
        WHERE LOWER(email) = ${email}
          AND COALESCE(account_status, 'active') != 'suspended'
        RETURNING id
      `;

      if (!updated || updated.length === 0) {
        return Response.json(
          {
            error:
              "No se pudo actualizar la contraseña. Verifica el estado de tu cuenta.",
          },
          { status: 403, headers: corsHeaders }
        );
      }

      await sql`UPDATE email_codes SET used = TRUE WHERE id = ${record.id}`;

      return Response.json(
        {
          ok: true,
          message: "Contraseña actualizada correctamente.",
        },
        { headers: corsHeaders }
      );
    }

    // ========================================================
    // 3. REGISTRO DE CUENTA NUEVA (DÍAS DE PRUEBA LEÍDOS DESDE /admin)
    // ========================================================
    if (purpose === "register") {
      if (!registerToken || record.register_token !== registerToken) {
        return Response.json(
          { error: "Sesión de registro no válida." },
          { status: 400, headers: corsHeaders }
        );
      }

      if (body?.checkOnly === true) {
        return Response.json({ ok: true }, { headers: corsHeaders });
      }

      const fullName =
        typeof body?.fullName === "string" ? body.fullName.trim() : "";
      const businessName =
        typeof body?.businessName === "string" ? body.businessName.trim() : "";
      const password = typeof body?.password === "string" ? body.password : "";

      if (!fullName || fullName.length < 2) {
        return Response.json(
          { error: "Escribe tu nombre completo." },
          { status: 400, headers: corsHeaders }
        );
      }

      if (!businessName || businessName.length < 2) {
        return Response.json(
          { error: "Escribe el nombre de tu negocio." },
          { status: 400, headers: corsHeaders }
        );
      }

      const pwdError = validatePasswordStrength(password);
      if (pwdError) {
        return Response.json(
          { error: pwdError },
          { status: 400, headers: corsHeaders }
        );
      }

      const existing = await sql`
        SELECT id FROM app_users WHERE LOWER(email) = ${email} LIMIT 1
      `;
      if (existing.length > 0) {
        return Response.json(
          { error: "Este correo ya está registrado. Inicia sesión." },
          { status: 409, headers: corsHeaders }
        );
      }

      const nameParts = fullName.split(/\s+/).filter(Boolean);
      const firstName = nameParts[0] || fullName;
      const lastName = nameParts.slice(1).join(" ") || "";
      const passwordHash = hashPassword(password);

      // Leer días de prueba dinámicos configurados en tu Panel Admin
      const saasSettings = await getSaasSettings();
      const hasTrial =
        saasSettings.trialEnabled && saasSettings.defaultTrialDays > 0;
      const trialDays = hasTrial ? saasSettings.defaultTrialDays : 0;
      const trialEndsAt = new Date(
        Date.now() + trialDays * 24 * 60 * 60 * 1000
      ).toISOString();
      const initialSubStatus = hasTrial ? "trial" : "expired";
      const initialPlanName = hasTrial
        ? `Prueba Gratis (${trialDays}d)`
        : "Sin Plan";

      const inserted = await sql`
        INSERT INTO app_users (
          email, first_name, last_name, second_last_name, birth_date,
          business_name, business_type, password_hash, role, account_status,
          subscription_status, plan_code, plan_name, billing_cycle,
          trial_ends_at, max_branches, last_active_at
        )
        VALUES (
          ${email}, ${firstName}, ${lastName}, ${null}, ${null},
          ${businessName}, '', ${passwordHash}, 'owner', 'active',
          ${initialSubStatus}, ${hasTrial ? "trial" : "none"},
          ${initialPlanName}, 'monthly',
          ${trialEndsAt}, 1, NOW()
        )
        RETURNING
          id, email, first_name, last_name, second_last_name, birth_date,
          business_name, business_type, subscription_status, plan_code,
          plan_name, billing_cycle, trial_ends_at, plan_expires_at, max_branches
      `;
      const user = inserted[0];

      await sql`UPDATE email_codes SET used = TRUE WHERE id = ${record.id}`;

      const sessionToken = await createSessionForUser(user, deviceLabel);
      const subInfo = computeSubscriptionInfo(user);

      return Response.json(
        {
          ok: true,
          token: sessionToken,
          redirectTo: "/",
          user: {
            id: user.id,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name || "",
            secondLastName: user.second_last_name,
            birthDate: user.birth_date,
            businessName: user.business_name || "",
            businessType: String(user.business_type || ""),
            role: "owner",
            ...subInfo,
          },
        },
        { headers: corsHeaders }
      );
    }

    // ========================================================
    // 4. COMPATIBILIDAD: ACCESO CON CÓDIGO OTP
    // ========================================================
    const userRows = await sql`
      SELECT
        id, email, first_name, last_name, second_last_name, birth_date,
        business_name,
        COALESCE(business_type, '') AS business_type,
        COALESCE(role, 'owner') AS role,
        COALESCE(account_status, 'active') AS account_status,
        COALESCE(subscription_status, 'trial') AS subscription_status,
        COALESCE(plan_code, 'trial') AS plan_code,
        COALESCE(plan_name, 'Prueba Gratis') AS plan_name,
        COALESCE(billing_cycle, 'monthly') AS billing_cycle,
        trial_ends_at,
        plan_expires_at,
        COALESCE(max_branches, 1) AS max_branches
      FROM app_users
      WHERE LOWER(email) = ${email}
      LIMIT 1
    `;
    const user = userRows[0];

    if (!user) {
      return Response.json(
        { error: "Este correo no está registrado. Crea una cuenta." },
        { status: 404, headers: corsHeaders }
      );
    }

    if (String(user.account_status).toLowerCase() === "suspended") {
      return Response.json(
        { error: "Esta cuenta se encuentra suspendida." },
        { status: 403, headers: corsHeaders }
      );
    }

    await sql`UPDATE email_codes SET used = TRUE WHERE id = ${record.id}`;
    const sessionToken = await createSessionForUser(user, deviceLabel);
    const subInfo = computeSubscriptionInfo(user);

    return Response.json(
      {
        ok: true,
        token: sessionToken,
        redirectTo:
          String(user.role).toLowerCase() === "superadmin" ? "/admin" : "/",
        user: {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name || "",
          secondLastName: user.second_last_name,
          birthDate: user.birth_date,
          businessName: user.business_name || "",
          businessType: String(user.business_type || ""),
          role: String(user.role).toLowerCase(),
          ...subInfo,
        },
      },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error("Error en verify-code:", error);
    return Response.json(
      { error: "Algo salió mal. Inténtalo de nuevo." },
      { status: 500, headers: corsHeaders }
    );
  }
}