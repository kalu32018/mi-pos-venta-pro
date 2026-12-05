import sql, { ensurePosSchema, getSuperAdminUser } from "@/app/api/utils/sql";

const responseHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

export interface PaymentMethodRecord {
  id: string;
  label: string;
  countryCode: string;
  currency: string;
  accountInfo: string;
  qrUrl: string;
  isActive: boolean;
}

const DEFAULT_PAYMENT_METHODS: PaymentMethodRecord[] = [
  {
    id: "bolivia",
    label: "Bolivia",
    countryCode: "BO",
    currency: "BOB (Bs.)",
    accountInfo: "",
    qrUrl: "",
    isActive: true,
  },
  {
    id: "binance",
    label: "Binance",
    countryCode: "USDT",
    currency: "USDT",
    accountInfo: "",
    qrUrl: "",
    isActive: false,
  },
  {
    id: "mexico",
    label: "México",
    countryCode: "MX",
    currency: "MXN ($)",
    accountInfo: "",
    qrUrl: "",
    isActive: false,
  },
  {
    id: "peru",
    label: "Perú",
    countryCode: "PE",
    currency: "PEN (S/)",
    accountInfo: "",
    qrUrl: "",
    isActive: false,
  },
  {
    id: "chile",
    label: "Chile",
    countryCode: "CL",
    currency: "CLP ($)",
    accountInfo: "",
    qrUrl: "",
    isActive: false,
  },
];

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: responseHeaders });
}

async function runSafe(promise: Promise<unknown>) {
  try {
    await promise;
  } catch {
    // Ignorar si ya existe
  }
}

function parseFeatures(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((x) => String(x || "").trim()).filter(Boolean);
  }
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((x) => String(x || "").trim()).filter(Boolean);
      }
    } catch {
      return raw
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function parseJsonArray(raw: unknown): any[] {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    } catch {}
  }
  return [];
}

function normalizePaymentMethods(
  raw: unknown,
  fallbackQr = "",
  fallbackBank = ""
): PaymentMethodRecord[] {
  const list = parseJsonArray(raw);
  const byId = new Map<string, any>();
  for (const item of list) {
    if (item && typeof item === "object" && typeof item.id === "string") {
      byId.set(item.id.toLowerCase(), item);
    }
  }

  return DEFAULT_PAYMENT_METHODS.map((def) => {
    const saved = byId.get(def.id);
    if (saved) {
      return {
        id: def.id,
        label: def.label,
        countryCode: def.countryCode,
        currency: def.currency,
        accountInfo: String(saved.accountInfo || "").slice(0, 800),
        qrUrl: String(saved.qrUrl || ""),
        isActive: Boolean(saved.isActive),
      };
    }
    if (def.id === "bolivia" && (fallbackQr || fallbackBank)) {
      return {
        ...def,
        qrUrl: fallbackQr,
        accountInfo: fallbackBank,
        isActive: true,
      };
    }
    return { ...def };
  });
}

function slugifyCode(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
}

async function ensureSaasTables() {
  await runSafe(ensurePosSchema());

  await runSafe(sql`
    CREATE TABLE IF NOT EXISTS saas_settings (
      id INTEGER PRIMARY KEY DEFAULT 1,
      trial_enabled BOOLEAN DEFAULT TRUE,
      default_trial_days INTEGER DEFAULT 14,
      payment_qr_url TEXT DEFAULT '',
      payment_bank_info TEXT DEFAULT '',
      support_whatsapp TEXT DEFAULT '59100000000',
      payment_methods JSONB DEFAULT '[]'::jsonb,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);
  await runSafe(
    sql`ALTER TABLE saas_settings ADD COLUMN IF NOT EXISTS payment_methods JSONB DEFAULT '[]'::jsonb`
  );
  await runSafe(sql`
    INSERT INTO saas_settings (id, trial_enabled, default_trial_days, payment_qr_url, payment_bank_info, support_whatsapp)
    VALUES (1, TRUE, 14, '', '', '59100000000')
    ON CONFLICT (id) DO NOTHING
  `);

  await runSafe(sql`
    CREATE TABLE IF NOT EXISTS saas_plans (
      id SERIAL PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      price_monthly NUMERIC DEFAULT 0,
      price_annual NUMERIC DEFAULT 0,
      currency TEXT DEFAULT 'BOB',
      max_branches INTEGER DEFAULT 1,
      features JSONB DEFAULT '[]'::jsonb,
      is_highlighted BOOLEAN DEFAULT FALSE,
      is_active BOOLEAN DEFAULT TRUE,
      sort_order INTEGER DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);
  await runSafe(
    sql`ALTER TABLE saas_plans ADD COLUMN IF NOT EXISTS description TEXT DEFAULT ''`
  );
  await runSafe(
    sql`ALTER TABLE saas_plans ADD COLUMN IF NOT EXISTS price_monthly NUMERIC DEFAULT 0`
  );
  await runSafe(
    sql`ALTER TABLE saas_plans ADD COLUMN IF NOT EXISTS price_annual NUMERIC DEFAULT 0`
  );
  await runSafe(
    sql`ALTER TABLE saas_plans ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'BOB'`
  );
  await runSafe(
    sql`ALTER TABLE saas_plans ADD COLUMN IF NOT EXISTS max_branches INTEGER DEFAULT 1`
  );
  await runSafe(
    sql`ALTER TABLE saas_plans ADD COLUMN IF NOT EXISTS features JSONB DEFAULT '[]'::jsonb`
  );
  await runSafe(
    sql`ALTER TABLE saas_plans ADD COLUMN IF NOT EXISTS is_highlighted BOOLEAN DEFAULT FALSE`
  );
  await runSafe(
    sql`ALTER TABLE saas_plans ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE`
  );
  await runSafe(
    sql`ALTER TABLE saas_plans ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0`
  );
  await runSafe(
    sql`ALTER TABLE saas_plans ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW()`
  );

  await runSafe(sql`
    CREATE TABLE IF NOT EXISTS subscription_requests (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      plan_id INTEGER,
      plan_code TEXT DEFAULT '',
      plan_name TEXT NOT NULL,
      selected_sector TEXT DEFAULT '',
      billing_cycle TEXT DEFAULT 'monthly',
      amount NUMERIC DEFAULT 0,
      currency TEXT DEFAULT 'BOB',
      payment_method TEXT DEFAULT 'QR',
      receipt_url TEXT DEFAULT '',
      user_note TEXT DEFAULT '',
      status TEXT DEFAULT 'pending',
      admin_note TEXT DEFAULT '',
      reviewed_by INTEGER,
      reviewed_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);
  await runSafe(
    sql`ALTER TABLE subscription_requests ADD COLUMN IF NOT EXISTS selected_sector TEXT DEFAULT ''`
  );

  await runSafe(sql`
    CREATE TABLE IF NOT EXISTS admin_payments (
      id SERIAL PRIMARY KEY,
      user_id INTEGER,
      plan_name TEXT DEFAULT 'Básico',
      plan_code TEXT DEFAULT '',
      billing_cycle TEXT DEFAULT 'monthly',
      amount NUMERIC DEFAULT 0,
      currency TEXT DEFAULT 'BOB',
      payment_method TEXT DEFAULT 'QR',
      status TEXT DEFAULT 'approved',
      note TEXT DEFAULT '',
      request_id INTEGER,
      receipt_url TEXT DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);
  await runSafe(
    sql`ALTER TABLE admin_payments ADD COLUMN IF NOT EXISTS billing_cycle TEXT DEFAULT 'monthly'`
  );
  await runSafe(
    sql`ALTER TABLE admin_payments ADD COLUMN IF NOT EXISTS plan_code TEXT DEFAULT ''`
  );
  await runSafe(
    sql`ALTER TABLE admin_payments ADD COLUMN IF NOT EXISTS request_id INTEGER`
  );
  await runSafe(
    sql`ALTER TABLE admin_payments ADD COLUMN IF NOT EXISTS receipt_url TEXT DEFAULT ''`
  );
  await runSafe(
    sql`ALTER TABLE app_users ADD COLUMN IF NOT EXISTS primary_sector TEXT DEFAULT ''`
  );
}

async function fetchFormattedPlans() {
  const rows = await sql`
    SELECT
      id, code, name, description,
      price_monthly, price_annual, currency,
      max_branches, features,
      is_highlighted, is_active, sort_order
    FROM saas_plans
    ORDER BY COALESCE(sort_order, 0) ASC, id ASC
  `;
  return rows.map((p: any) => ({
    id: Number(p.id),
    code: String(p.code || ""),
    name: String(p.name || ""),
    description: String(p.description || ""),
    priceMonthly: Number(p.price_monthly || 0),
    priceAnnual: Number(p.price_annual || 0),
    currency: String(p.currency || "BOB"),
    maxBranches: Math.max(1, Number(p.max_branches || 1)),
    features: parseFeatures(p.features),
    isHighlighted: Boolean(p.is_highlighted),
    isActive:
      p.is_active === null || p.is_active === undefined
        ? true
        : Boolean(p.is_active),
    sortOrder: Number(p.sort_order || 0),
  }));
}

export async function GET(request: Request) {
  try {
    const admin = await getSuperAdminUser(request);
    if (!admin) {
      return Response.json(
        { error: "No autorizado." },
        { status: 401, headers: responseHeaders }
      );
    }

    await ensureSaasTables();

    // 1. Settings (aislado)
    let settings = {
      trialEnabled: true,
      defaultTrialDays: 14,
      paymentQrUrl: "",
      paymentBankInfo: "",
      supportWhatsapp: "59100000000",
      paymentMethods: normalizePaymentMethods([]),
    };
    try {
      const settingsRows = await sql`
        SELECT
          trial_enabled,
          default_trial_days,
          payment_qr_url,
          payment_bank_info,
          support_whatsapp,
          payment_methods
        FROM saas_settings
        WHERE id = 1
        LIMIT 1
      `;
      const s = settingsRows[0];
      if (s) {
        const fallbackQr = String(s.payment_qr_url || "");
        const fallbackBank = String(s.payment_bank_info || "");
        settings = {
          trialEnabled: Boolean(s.trial_enabled),
          defaultTrialDays: Math.max(0, Number(s.default_trial_days ?? 14)),
          paymentQrUrl: fallbackQr,
          paymentBankInfo: fallbackBank,
          supportWhatsapp: String(s.support_whatsapp || "59100000000"),
          paymentMethods: normalizePaymentMethods(
            s.payment_methods,
            fallbackQr,
            fallbackBank
          ),
        };
      }
    } catch (e) {
      console.error("Warning settings GET /api/admin/saas:", e);
    }

    // 2. Planes (aislado)
    let plans: any[] = [];
    try {
      plans = await fetchFormattedPlans();
    } catch (e) {
      console.error("Warning plans GET /api/admin/saas:", e);
    }

    // 3. Solicitudes (aislado)
    let requests: any[] = [];
    try {
      const requestsRows = await sql`
        SELECT
          r.id,
          r.user_id,
          r.plan_id,
          r.plan_code,
          r.plan_name,
          r.selected_sector,
          r.billing_cycle,
          r.amount,
          r.currency,
          r.payment_method,
          r.receipt_url,
          r.user_note,
          r.status,
          r.admin_note,
          r.reviewed_at,
          r.created_at,
          u.email AS user_email,
          TRIM(CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, ''))) AS user_name,
          COALESCE(u.business_name, '') AS business_name,
          COALESCE(NULLIF(r.selected_sector, ''), u.business_type, '') AS business_type
        FROM subscription_requests r
        LEFT JOIN app_users u ON u.id::text = r.user_id::text
        ORDER BY
          CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END,
          r.created_at DESC
        LIMIT 150
      `;
      requests = requestsRows.map((r: any) => ({
        id: Number(r.id),
        userId: Number(r.user_id),
        planId: r.plan_id ? Number(r.plan_id) : null,
        planCode: String(r.plan_code || ""),
        planName: String(r.plan_name || ""),
        billingCycle: String(r.billing_cycle || "monthly"),
        amount: Number(r.amount || 0),
        currency: String(r.currency || "BOB"),
        paymentMethod: String(r.payment_method || "QR"),
        receiptUrl: String(r.receipt_url || ""),
        userNote: String(r.user_note || ""),
        status: String(r.status || "pending"),
        adminNote: String(r.admin_note || ""),
        reviewedAt: r.reviewed_at || null,
        createdAt: r.created_at || null,
        userEmail: String(r.user_email || ""),
        userName: String(r.user_name || "Usuario"),
        businessName: String(r.business_name || ""),
        businessType: String(r.business_type || ""),
      }));
    } catch (e) {
      console.error("Warning requests GET /api/admin/saas:", e);
    }

    // 4. Pagos (aislado)
    let payments: any[] = [];
    try {
      const paymentsRows = await sql`
        SELECT
          p.id,
          p.user_id,
          p.plan_name,
          p.plan_code,
          p.billing_cycle,
          p.amount,
          p.currency,
          p.payment_method,
          p.status,
          p.note,
          p.receipt_url,
          p.created_at,
          u.email AS user_email,
          TRIM(CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, ''))) AS user_name,
          COALESCE(u.business_name, '') AS business_name
        FROM admin_payments p
        LEFT JOIN app_users u ON u.id::text = p.user_id::text
        ORDER BY p.created_at DESC
        LIMIT 200
      `;
      payments = paymentsRows.map((p: any) => ({
        id: Number(p.id),
        userId: p.user_id ? Number(p.user_id) : null,
        planName: String(p.plan_name || ""),
        planCode: String(p.plan_code || ""),
        billingCycle: String(p.billing_cycle || "monthly"),
        amount: Number(p.amount || 0),
        currency: String(p.currency || "BOB"),
        paymentMethod: String(p.payment_method || "QR"),
        status: String(p.status || "approved"),
        note: String(p.note || ""),
        receiptUrl: String(p.receipt_url || ""),
        createdAt: p.created_at || null,
        userEmail: String(p.user_email || ""),
        userName: String(p.user_name || "Usuario"),
        businessName: String(p.business_name || ""),
      }));
    } catch (e) {
      console.error("Warning payments GET /api/admin/saas:", e);
    }

    const pendingCount = requests.filter(
      (r) => String(r.status).toLowerCase() === "pending"
    ).length;

    return Response.json(
      {
        settings,
        plans,
        requests,
        payments,
        pendingRequestsCount: pendingCount,
      },
      { headers: responseHeaders }
    );
  } catch (error) {
    console.error("Error GET /api/admin/saas:", error);
    return Response.json(
      {
        error: "No se pudo cargar la configuración SaaS.",
        detail: error instanceof Error ? error.message : String(error),
      },
      { status: 500, headers: responseHeaders }
    );
  }
}

export async function POST(request: Request) {
  try {
    const admin = await getSuperAdminUser(request);
    if (!admin) {
      return Response.json(
        { error: "No autorizado." },
        { status: 401, headers: responseHeaders }
      );
    }

    await ensureSaasTables();
    const body = await request.json();
    const action = typeof body?.action === "string" ? body.action : "";

    // ── GUARDAR CONFIGURACIÓN DE PRUEBA Y/O MÉTODOS DE PAGO POR PAÍS ──
    if (action === "save_settings") {
      const currentRows = await sql`
        SELECT trial_enabled, default_trial_days, payment_qr_url, payment_bank_info, support_whatsapp, payment_methods
        FROM saas_settings
        WHERE id = 1
        LIMIT 1
      `;
      const cur = currentRows[0];

      const trialEnabled =
        body?.trialEnabled !== undefined
          ? Boolean(body.trialEnabled)
          : cur
          ? Boolean(cur.trial_enabled)
          : true;

      const rawDays =
        body?.defaultTrialDays !== undefined
          ? Number(body.defaultTrialDays)
          : cur
          ? Number(cur.default_trial_days ?? 14)
          : 14;
      const defaultTrialDays = Number.isFinite(rawDays)
        ? Math.max(0, Math.min(3650, Math.round(rawDays)))
        : 14;

      const supportWhatsapp =
        typeof body?.supportWhatsapp === "string"
          ? body.supportWhatsapp.replace(/[^\d+]/g, "").slice(0, 20)
          : cur
          ? String(cur.support_whatsapp || "59100000000")
          : "59100000000";

      const paymentMethods = Array.isArray(body?.paymentMethods)
        ? normalizePaymentMethods(body.paymentMethods)
        : normalizePaymentMethods(
            cur?.payment_methods,
            String(cur?.payment_qr_url || ""),
            String(cur?.payment_bank_info || "")
          );

      for (const m of paymentMethods) {
        if (m.qrUrl.length > 500_000) {
          return Response.json(
            {
              error: `La imagen QR de ${m.label} es muy pesada. Sube una imagen más ligera.`,
            },
            { status: 400, headers: responseHeaders }
          );
        }
      }

      const primaryMethod =
        paymentMethods.find(
          (m) => m.id === "bolivia" && (m.qrUrl || m.accountInfo)
        ) ||
        paymentMethods.find((m) => m.isActive && (m.qrUrl || m.accountInfo)) ||
        paymentMethods[0];

      const paymentQrUrl =
        typeof body?.paymentQrUrl === "string" &&
        !Array.isArray(body?.paymentMethods)
          ? body.paymentQrUrl.trim()
          : primaryMethod?.qrUrl || "";

      const paymentBankInfo =
        typeof body?.paymentBankInfo === "string" &&
        !Array.isArray(body?.paymentMethods)
          ? body.paymentBankInfo.trim().slice(0, 800)
          : primaryMethod?.accountInfo || "";

      const methodsJson = JSON.stringify(paymentMethods);

      await sql`
        INSERT INTO saas_settings (
          id, trial_enabled, default_trial_days, payment_qr_url,
          payment_bank_info, support_whatsapp, payment_methods, updated_at
        )
        VALUES (
          1, ${trialEnabled}, ${defaultTrialDays}, ${paymentQrUrl},
          ${paymentBankInfo}, ${supportWhatsapp}, ${methodsJson}, NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
          trial_enabled = EXCLUDED.trial_enabled,
          default_trial_days = EXCLUDED.default_trial_days,
          payment_qr_url = EXCLUDED.payment_qr_url,
          payment_bank_info = EXCLUDED.payment_bank_info,
          support_whatsapp = EXCLUDED.support_whatsapp,
          payment_methods = EXCLUDED.payment_methods,
          updated_at = NOW()
      `;

      return Response.json(
        {
          ok: true,
          message: "Configuración guardada correctamente.",
          settings: {
            trialEnabled,
            defaultTrialDays,
            paymentQrUrl,
            paymentBankInfo,
            supportWhatsapp,
            paymentMethods,
          },
        },
        { headers: responseHeaders }
      );
    }

    // ── CREAR O EDITAR PLAN (DEVUELVE LA LISTA ACTUALIZADA DE PLANES) ──
    if (action === "save_plan") {
      const id = body?.id ? Number(body.id) : null;
      const name = typeof body?.name === "string" ? body.name.trim() : "";
      const description =
        typeof body?.description === "string" ? body.description.trim() : "";
      const rawMonthly = Number(body?.priceMonthly ?? 0);
      const rawAnnual = Number(body?.priceAnnual ?? 0);
      const priceMonthly = Number.isFinite(rawMonthly)
        ? Math.max(0, rawMonthly)
        : 0;
      const priceAnnual = Number.isFinite(rawAnnual)
        ? Math.max(0, rawAnnual)
        : 0;
      const rawBranches = Number(body?.maxBranches ?? 1);
      const maxBranches = Number.isFinite(rawBranches)
        ? Math.max(1, Math.min(100, Math.round(rawBranches)))
        : 1;
      const isHighlighted = Boolean(body?.isHighlighted);
      const isActive =
        body?.isActive === undefined ? true : Boolean(body.isActive);
      const rawSort = Number(body?.sortOrder ?? 0);
      const sortOrder = Number.isFinite(rawSort) ? Math.round(rawSort) : 0;
      const features: string[] = Array.isArray(body?.features)
        ? body.features
            .map((f: unknown) => String(f || "").trim())
            .filter(Boolean)
            .slice(0, 8)
        : [];

      if (!name || name.length < 2) {
        return Response.json(
          {
            error: "Escribe un nombre válido para el plan (mínimo 2 letras).",
          },
          { status: 400, headers: responseHeaders }
        );
      }

      const featuresJson = JSON.stringify(features);

      if (id) {
        await sql`
          UPDATE saas_plans
          SET
            name = ${name},
            description = ${description},
            price_monthly = ${priceMonthly},
            price_annual = ${priceAnnual},
            max_branches = ${maxBranches},
            features = ${featuresJson},
            is_highlighted = ${isHighlighted},
            is_active = ${isActive},
            sort_order = ${sortOrder},
            updated_at = NOW()
          WHERE id = ${id}
        `;
        const plans = await fetchFormattedPlans();
        return Response.json(
          { ok: true, message: `Plan "${name}" actualizado.`, plans },
          { headers: responseHeaders }
        );
      }

      const rawCode =
        typeof body?.code === "string" && body.code.trim()
          ? body.code.trim()
          : name;
      let code = slugifyCode(rawCode) || `plan_${Date.now()}`;
      const dup =
        await sql`SELECT id FROM saas_plans WHERE code = ${code} LIMIT 1`;
      if (dup.length > 0) {
        code = `${code}_${Date.now().toString().slice(-4)}`;
      }

      await sql`
        INSERT INTO saas_plans (
          code, name, description, price_monthly, price_annual, currency,
          max_branches, features, is_highlighted, is_active, sort_order
        )
        VALUES (
          ${code}, ${name}, ${description}, ${priceMonthly}, ${priceAnnual}, 'BOB',
          ${maxBranches}, ${featuresJson}, ${isHighlighted}, ${isActive}, ${sortOrder}
        )
      `;

      const plans = await fetchFormattedPlans();
      return Response.json(
        { ok: true, message: `Plan "${name}" guardado correctamente.`, plans },
        { headers: responseHeaders }
      );
    }

    if (action === "toggle_plan") {
      const id = Number(body?.id);
      const isActive = Boolean(body?.isActive);
      if (!id) {
        return Response.json(
          { error: "ID de plan inválido." },
          { status: 400, headers: responseHeaders }
        );
      }
      await sql`
        UPDATE saas_plans SET is_active = ${isActive}, updated_at = NOW() WHERE id = ${id}
      `;
      const plans = await fetchFormattedPlans();
      return Response.json({ ok: true, plans }, { headers: responseHeaders });
    }

    if (action === "delete_plan") {
      const id = Number(body?.id);
      if (!id) {
        return Response.json(
          { error: "ID de plan inválido." },
          { status: 400, headers: responseHeaders }
        );
      }
      await sql`DELETE FROM saas_plans WHERE id = ${id}`;
      const plans = await fetchFormattedPlans();
      return Response.json(
        { ok: true, message: "Plan eliminado.", plans },
        { headers: responseHeaders }
      );
    }

    if (action === "review_request") {
      const requestId = Number(body?.requestId);
      const decision = body?.decision === "approve" ? "approved" : "rejected";
      const adminNote =
        typeof body?.adminNote === "string"
          ? body.adminNote.trim().slice(0, 400)
          : "";

      if (!requestId) {
        return Response.json(
          { error: "Solicitud inválida." },
          { status: 400, headers: responseHeaders }
        );
      }

      const reqRows = await sql`
        SELECT * FROM subscription_requests WHERE id = ${requestId} LIMIT 1
      `;
      const reqRow = reqRows[0];
      if (!reqRow) {
        return Response.json(
          { error: "No se encontró la solicitud." },
          { status: 404, headers: responseHeaders }
        );
      }

      if (String(reqRow.status).toLowerCase() !== "pending") {
        return Response.json(
          { error: "Esta solicitud ya fue revisada anteriormente." },
          { status: 400, headers: responseHeaders }
        );
      }

      await sql`
        UPDATE subscription_requests
        SET
          status = ${decision},
          admin_note = ${adminNote},
          reviewed_by = ${admin.numericId},
          reviewed_at = NOW()
        WHERE id = ${requestId}
      `;

      if (decision === "approved") {
        const isAnnual = String(reqRow.billing_cycle || "monthly") === "annual";
        const daysToAdd = isAnnual ? 365 : 30;
        const expiresAt = new Date(
          Date.now() + daysToAdd * 24 * 60 * 60 * 1000
        ).toISOString();
        const selectedSector = String(reqRow.selected_sector || "")
          .trim()
          .toLowerCase();

        let maxBranches = 1;
        if (reqRow.plan_id) {
          const pRows = await sql`
            SELECT max_branches FROM saas_plans WHERE id = ${reqRow.plan_id} LIMIT 1
          `;
          if (pRows[0]?.max_branches) {
            maxBranches = Math.max(1, Number(pRows[0].max_branches));
          }
        }

        await sql`
          UPDATE app_users
          SET
            subscription_status = 'active',
            plan_code = ${String(reqRow.plan_code || "paid")},
            plan_name = ${String(reqRow.plan_name || "Plan Activo")},
            billing_cycle = ${isAnnual ? "annual" : "monthly"},
            plan_expires_at = ${expiresAt},
            max_branches = ${maxBranches},
            business_type = CASE
              WHEN ${selectedSector} <> '' THEN ${selectedSector}
              ELSE business_type
            END,
            primary_sector = CASE
              WHEN COALESCE(primary_sector, '') = '' AND ${selectedSector} <> '' THEN ${selectedSector}
              ELSE primary_sector
            END
          WHERE id::text = ${String(reqRow.user_id)}
        `;

        await sql`
          INSERT INTO admin_payments (
            user_id, plan_name, plan_code, billing_cycle, amount, currency,
            payment_method, status, note, request_id, receipt_url, created_at
          )
          VALUES (
            ${reqRow.user_id},
            ${String(reqRow.plan_name || "Plan Activo")},
            ${String(reqRow.plan_code || "paid")},
            ${isAnnual ? "annual" : "monthly"},
            ${Number(reqRow.amount || 0)},
            ${String(reqRow.currency || "BOB")},
            ${String(reqRow.payment_method || "QR")},
            'approved',
            ${adminNote || `Solicitud #${requestId} aprobada`},
            ${requestId},
            ${String(reqRow.receipt_url || "")},
            NOW()
          )
        `;

        return Response.json(
          {
            ok: true,
            message: `Solicitud aprobada. Plan activado por ${daysToAdd} días.`,
          },
          { headers: responseHeaders }
        );
      }

      return Response.json(
        { ok: true, message: "Solicitud rechazada." },
        { headers: responseHeaders }
      );
    }

    if (action === "record_manual_payment") {
      const userEmail =
        typeof body?.userEmail === "string"
          ? body.userEmail.trim().toLowerCase()
          : "";
      const planId = Number(body?.planId);
      const billingCycle =
        body?.billingCycle === "annual" ? "annual" : "monthly";
      const paymentMethod =
        typeof body?.paymentMethod === "string" && body.paymentMethod.trim()
          ? body.paymentMethod.trim()
          : "QR";
      const customAmount =
        body?.amount !== undefined && body?.amount !== ""
          ? Number(body.amount)
          : null;
      const note =
        typeof body?.note === "string" ? body.note.trim().slice(0, 300) : "";

      if (!userEmail) {
        return Response.json(
          { error: "Escribe el correo electrónico del cliente." },
          { status: 400, headers: responseHeaders }
        );
      }

      const userRows = await sql`
        SELECT id, email, business_name FROM app_users WHERE LOWER(email) = ${userEmail} LIMIT 1
      `;
      const targetUser = userRows[0];
      if (!targetUser) {
        return Response.json(
          { error: `No existe ningún usuario registrado con "${userEmail}".` },
          { status: 404, headers: responseHeaders }
        );
      }

      const planRows = await sql`
        SELECT id, code, name, price_monthly, price_annual, max_branches
        FROM saas_plans
        WHERE id = ${planId}
        LIMIT 1
      `;
      const plan = planRows[0];
      if (!plan) {
        return Response.json(
          { error: "Selecciona un plan válido." },
          { status: 400, headers: responseHeaders }
        );
      }

      const daysToAdd = billingCycle === "annual" ? 365 : 30;
      const expiresAt = new Date(
        Date.now() + daysToAdd * 24 * 60 * 60 * 1000
      ).toISOString();
      const finalAmount =
        customAmount !== null &&
        Number.isFinite(customAmount) &&
        customAmount >= 0
          ? customAmount
          : Number(
              billingCycle === "annual" ? plan.price_annual : plan.price_monthly
            );

      await sql`
        UPDATE app_users
        SET
          subscription_status = 'active',
          plan_code = ${String(plan.code)},
          plan_name = ${String(plan.name)},
          billing_cycle = ${billingCycle},
          plan_expires_at = ${expiresAt},
          max_branches = ${Math.max(1, Number(plan.max_branches || 1))}
        WHERE id::text = ${String(targetUser.id)}
      `;

      await sql`
        INSERT INTO admin_payments (
          user_id, plan_name, plan_code, billing_cycle, amount, currency,
          payment_method, status, note, created_at
        )
        VALUES (
          ${targetUser.id},
          ${String(plan.name)},
          ${String(plan.code)},
          ${billingCycle},
          ${finalAmount},
          'BOB',
          ${paymentMethod},
          'approved',
          ${note || "Pago registrado manualmente por Administrador"},
          NOW()
        )
      `;

      return Response.json(
        {
          ok: true,
          message: `Pago registrado y ${plan.name} activado por ${daysToAdd} días para ${targetUser.email}.`,
        },
        { headers: responseHeaders }
      );
    }

    return Response.json(
      { error: "Acción no reconocida." },
      { status: 400, headers: responseHeaders }
    );
  } catch (error) {
    console.error("Error POST /api/admin/saas:", error);
    return Response.json(
      {
        error:
          error instanceof Error
            ? `No se pudo guardar: ${error.message}`
            : "No se pudo guardar el cambio.",
      },
      { status: 500, headers: responseHeaders }
    );
  }
}