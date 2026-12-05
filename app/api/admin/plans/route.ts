import sql, {
  ensurePosSchema,
  getSaasSettings,
  getSuperAdminUser,
} from "@/app/api/utils/sql";

function slugifyCode(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 32) || `plan_${Date.now()}`
  );
}

function parseFeatures(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((x) => String(x || "").trim()).filter(Boolean);
  }
  if (typeof raw === "string") {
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

export async function GET(request: Request) {
  const admin = await getSuperAdminUser(request);
  if (!admin) {
    return Response.json({ error: "No autorizado." }, { status: 403 });
  }

  try {
    await ensurePosSchema();
    const settings = await getSaasSettings();
    const rows = await sql`
      SELECT
        id, code, name, description,
        COALESCE(price_monthly, 0)::numeric AS price_monthly,
        COALESCE(price_annual, 0)::numeric AS price_annual,
        COALESCE(max_branches, 1)::int AS max_branches,
        COALESCE(features, '[]') AS features,
        COALESCE(is_highlighted, FALSE) AS is_highlighted,
        COALESCE(is_active, TRUE) AS is_active,
        COALESCE(sort_order, 0)::int AS sort_order
      FROM saas_plans
      ORDER BY sort_order ASC, id ASC
    `;

    const plans = rows.map((r) => ({
      id: Number(r.id),
      code: String(r.code),
      name: String(r.name),
      description: String(r.description || ""),
      priceMonthly: Number(r.price_monthly || 0),
      priceAnnual: Number(r.price_annual || 0),
      maxBranches: Math.max(1, Number(r.max_branches || 1)),
      features: parseFeatures(r.features),
      isHighlighted: Boolean(r.is_highlighted),
      isActive: Boolean(r.is_active),
      sortOrder: Number(r.sort_order || 0),
    }));

    return Response.json({ ok: true, settings, plans });
  } catch (error) {
    console.error("Error GET /api/admin/plans:", error);
    return Response.json(
      { error: "No se pudieron cargar los planes." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const admin = await getSuperAdminUser(request);
  if (!admin) {
    return Response.json({ error: "No autorizado." }, { status: 403 });
  }

  try {
    await ensurePosSchema();
    const body = await request.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    if (!name || name.length < 2) {
      return Response.json(
        { error: "Escribe el nombre del plan." },
        { status: 400 }
      );
    }

    const rawCode =
      typeof body?.code === "string" && body.code.trim()
        ? slugifyCode(body.code)
        : slugifyCode(name);
    const description =
      typeof body?.description === "string" ? body.description.trim() : "";
    const priceMonthly = Math.max(0, Number(body?.priceMonthly || 0));
    const priceAnnual = Math.max(0, Number(body?.priceAnnual || 0));
    const maxBranches = Math.max(
      1,
      Math.min(100, Number(body?.maxBranches || 1))
    );
    const features = parseFeatures(body?.features);
    const isHighlighted = Boolean(body?.isHighlighted);
    const isActive = body?.isActive !== false;
    const sortOrder = Number(body?.sortOrder || 0);

    // Garantizar código único
    let finalCode = rawCode;
    const dup =
      await sql`SELECT id FROM saas_plans WHERE code = ${finalCode} LIMIT 1`;
    if (dup.length > 0) {
      finalCode = `${rawCode}_${Date.now().toString().slice(-4)}`;
    }

    const inserted = await sql`
      INSERT INTO saas_plans (
        code, name, description, price_monthly, price_annual,
        max_branches, features, is_highlighted, is_active, sort_order
      )
      VALUES (
        ${finalCode}, ${name}, ${description}, ${priceMonthly}, ${priceAnnual},
        ${maxBranches}, ${JSON.stringify(
      features
    )}, ${isHighlighted}, ${isActive}, ${sortOrder}
      )
      RETURNING id, code, name
    `;

    return Response.json({ ok: true, plan: inserted[0] });
  } catch (error) {
    console.error("Error POST /api/admin/plans:", error);
    return Response.json(
      { error: "No se pudo crear el plan." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const admin = await getSuperAdminUser(request);
  if (!admin) {
    return Response.json({ error: "No autorizado." }, { status: 403 });
  }

  try {
    await ensurePosSchema();
    const body = await request.json();

    // ── A) ACTUALIZAR CONFIGURACIÓN GLOBAL (DÍAS DE PRUEBA + QR DE PAGO) ──
    if (body?.target === "settings") {
      const trialDays = Math.max(
        0,
        Math.min(365, Math.floor(Number(body?.defaultTrialDays ?? 14)))
      );
      const trialEnabled = trialDays > 0 && body?.trialEnabled !== false;
      const paymentQrUrl =
        typeof body?.paymentQrUrl === "string" ? body.paymentQrUrl.trim() : "";
      const paymentBankInfo =
        typeof body?.paymentBankInfo === "string"
          ? body.paymentBankInfo.trim()
          : "";
      const whatsappSupport =
        typeof body?.whatsappSupport === "string" && body.whatsappSupport.trim()
          ? body.whatsappSupport.trim()
          : "https://wa.me/59100000000";

      await sql`
        INSERT INTO saas_settings (
          id, default_trial_days, trial_enabled, payment_qr_url,
          payment_bank_info, whatsapp_support, updated_at
        )
        VALUES (
          1, ${trialDays}, ${trialEnabled}, ${paymentQrUrl},
          ${paymentBankInfo}, ${whatsappSupport}, NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
          default_trial_days = EXCLUDED.default_trial_days,
          trial_enabled = EXCLUDED.trial_enabled,
          payment_qr_url = EXCLUDED.payment_qr_url,
          payment_bank_info = EXCLUDED.payment_bank_info,
          whatsapp_support = EXCLUDED.whatsapp_support,
          updated_at = NOW()
      `;

      const updated = await getSaasSettings();
      return Response.json({ ok: true, settings: updated });
    }

    // ── B) ACTUALIZAR UN PLAN EXISTENTE ──
    const planId = Number(body?.id || 0);
    if (!planId) {
      return Response.json({ error: "ID de plan no válido." }, { status: 400 });
    }

    if (body?.toggleActiveOnly === true) {
      const nextActive = Boolean(body?.isActive);
      await sql`
        UPDATE saas_plans
        SET is_active = ${nextActive}, updated_at = NOW()
        WHERE id = ${planId}
      `;
      return Response.json({ ok: true });
    }

    const name = typeof body?.name === "string" ? body.name.trim() : "";
    if (!name || name.length < 2) {
      return Response.json(
        { error: "Escribe el nombre del plan." },
        { status: 400 }
      );
    }

    const description =
      typeof body?.description === "string" ? body.description.trim() : "";
    const priceMonthly = Math.max(0, Number(body?.priceMonthly || 0));
    const priceAnnual = Math.max(0, Number(body?.priceAnnual || 0));
    const maxBranches = Math.max(
      1,
      Math.min(100, Number(body?.maxBranches || 1))
    );
    const features = parseFeatures(body?.features);
    const isHighlighted = Boolean(body?.isHighlighted);
    const isActive = body?.isActive !== false;
    const sortOrder = Number(body?.sortOrder || 0);

    await sql`
      UPDATE saas_plans
      SET
        name = ${name},
        description = ${description},
        price_monthly = ${priceMonthly},
        price_annual = ${priceAnnual},
        max_branches = ${maxBranches},
        features = ${JSON.stringify(features)},
        is_highlighted = ${isHighlighted},
        is_active = ${isActive},
        sort_order = ${sortOrder},
        updated_at = NOW()
      WHERE id = ${planId}
    `;

    return Response.json({ ok: true });
  } catch (error) {
    console.error("Error PATCH /api/admin/plans:", error);
    return Response.json(
      { error: "No se pudo guardar los cambios." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const admin = await getSuperAdminUser(request);
  if (!admin) {
    return Response.json({ error: "No autorizado." }, { status: 403 });
  }

  try {
    await ensurePosSchema();
    const url = new URL(request.url);
    let planId = Number(url.searchParams.get("id") || 0);
    if (!planId) {
      const body = await request.json().catch(() => ({}));
      planId = Number(body?.id || 0);
    }

    if (!planId) {
      return Response.json({ error: "ID de plan no válido." }, { status: 400 });
    }

    await sql`DELETE FROM saas_plans WHERE id = ${planId}`;
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Error DELETE /api/admin/plans:", error);
    return Response.json(
      { error: "No se pudo eliminar el plan." },
      { status: 500 }
    );
  }
}