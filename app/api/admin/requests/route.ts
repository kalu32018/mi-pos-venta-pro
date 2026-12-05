import sql, { ensurePosSchema, getSuperAdminUser } from "@/app/api/utils/sql";

export async function GET(request: Request) {
  const admin = await getSuperAdminUser(request);
  if (!admin) {
    return Response.json({ error: "No autorizado." }, { status: 403 });
  }

  try {
    await ensurePosSchema();

    const requestRows = await sql`
      SELECT
        r.id,
        r.user_id,
        r.plan_id,
        COALESCE(r.plan_code, '') AS plan_code,
        COALESCE(r.plan_name, '') AS plan_name,
        COALESCE(r.billing_cycle, 'monthly') AS billing_cycle,
        COALESCE(r.amount, 0)::numeric AS amount,
        COALESCE(r.payment_method, 'QR') AS payment_method,
        COALESCE(r.receipt_image, '') AS receipt_image,
        COALESCE(r.user_note, '') AS user_note,
        COALESCE(r.status, 'pending') AS status,
        COALESCE(r.admin_note, '') AS admin_note,
        r.reviewed_at,
        r.created_at,
        COALESCE(u.email, '') AS user_email,
        COALESCE(u.business_name, '') AS business_name,
        COALESCE(u.business_type, '') AS business_type,
        TRIM(CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, ''))) AS full_name
      FROM subscription_requests r
      LEFT JOIN app_users u ON u.id = r.user_id
      ORDER BY
        CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END ASC,
        r.created_at DESC
      LIMIT 150
    `;

    const paymentRows = await sql`
      SELECT
        p.id,
        p.user_id,
        COALESCE(p.plan_name, 'Plan') AS plan_name,
        COALESCE(p.amount, 0)::numeric AS amount,
        COALESCE(p.currency, 'BOB') AS currency,
        COALESCE(p.payment_method, 'QR') AS payment_method,
        COALESCE(p.status, 'approved') AS status,
        COALESCE(p.note, '') AS note,
        COALESCE(p.billing_cycle, 'monthly') AS billing_cycle,
        p.created_at,
        COALESCE(NULLIF(p.user_email, ''), u.email, '') AS user_email,
        COALESCE(NULLIF(p.business_name, ''), u.business_name, '') AS business_name
      FROM admin_payments p
      LEFT JOIN app_users u ON u.id = p.user_id
      ORDER BY p.created_at DESC
      LIMIT 200
    `;

    const requests = requestRows.map((r) => ({
      id: Number(r.id),
      userId: Number(r.user_id),
      planId: r.plan_id ? Number(r.plan_id) : null,
      planCode: String(r.plan_code || ""),
      planName: String(r.plan_name || "Plan"),
      billingCycle: String(r.billing_cycle || "monthly"),
      amount: Number(r.amount || 0),
      paymentMethod: String(r.payment_method || "QR"),
      receiptImage: String(r.receipt_image || ""),
      userNote: String(r.user_note || ""),
      status: String(r.status || "pending") as
        | "pending"
        | "approved"
        | "rejected",
      adminNote: String(r.admin_note || ""),
      reviewedAt: r.reviewed_at ? new Date(r.reviewed_at).toISOString() : null,
      createdAt: r.created_at ? new Date(r.created_at).toISOString() : null,
      userEmail: String(r.user_email || ""),
      businessName: String(r.business_name || ""),
      businessType: String(r.business_type || ""),
      fullName: String(r.full_name || "Usuario"),
    }));

    const payments = paymentRows.map((p) => ({
      id: Number(p.id),
      userId: p.user_id ? Number(p.user_id) : null,
      planName: String(p.plan_name || "Plan"),
      amount: Number(p.amount || 0),
      currency: String(p.currency || "BOB"),
      paymentMethod: String(p.payment_method || "QR"),
      status: String(p.status || "approved"),
      note: String(p.note || ""),
      billingCycle: String(p.billing_cycle || "monthly"),
      createdAt: p.created_at ? new Date(p.created_at).toISOString() : null,
      userEmail: String(p.user_email || ""),
      businessName: String(p.business_name || ""),
    }));

    const pendingCount = requests.filter((r) => r.status === "pending").length;
    const totalApprovedAmount = payments
      .filter((p) => p.status === "approved")
      .reduce((acc, p) => acc + p.amount, 0);

    return Response.json({
      ok: true,
      requests,
      payments,
      stats: {
        pendingCount,
        totalRequests: requests.length,
        totalPayments: payments.length,
        totalApprovedAmount,
      },
    });
  } catch (error) {
    console.error("Error GET /api/admin/requests:", error);
    return Response.json(
      { error: "No se pudieron cargar solicitudes y pagos." },
      { status: 500 }
    );
  }
}

// ── APROBAR O RECHAZAR UNA SOLICITUD DE COMPROBANTE ──
export async function PATCH(request: Request) {
  const admin = await getSuperAdminUser(request);
  if (!admin) {
    return Response.json({ error: "No autorizado." }, { status: 403 });
  }

  try {
    await ensurePosSchema();
    const body = await request.json();
    const requestId = Number(body?.id || 0);
    const action = body?.action === "reject" ? "reject" : "approve";
    const adminNote =
      typeof body?.adminNote === "string" ? body.adminNote.trim() : "";

    if (!requestId) {
      return Response.json({ error: "Solicitud no válida." }, { status: 400 });
    }

    const reqRows = await sql`
      SELECT
        r.*,
        COALESCE(u.email, '') AS user_email,
        COALESCE(u.business_name, '') AS business_name,
        u.plan_expires_at AS current_plan_expires_at
      FROM subscription_requests r
      LEFT JOIN app_users u ON u.id = r.user_id
      WHERE r.id = ${requestId}
      LIMIT 1
    `;
    const req = reqRows[0];
    if (!req) {
      return Response.json(
        { error: "Solicitud no encontrada." },
        { status: 404 }
      );
    }

    if (String(req.status) !== "pending") {
      return Response.json(
        { error: "Esta solicitud ya fue procesada anteriormente." },
        { status: 400 }
      );
    }

    if (action === "reject") {
      await sql`
        UPDATE subscription_requests
        SET
          status = 'rejected',
          admin_note = ${
            adminNote || "Comprobante rechazado por administración."
          },
          reviewed_by = ${admin.numericId},
          reviewed_at = NOW()
        WHERE id = ${requestId}
      `;
      return Response.json({ ok: true, status: "rejected" });
    }

    // APROBAR: obtener límite de sucursales del plan
    let maxBranches = 1;
    if (req.plan_id) {
      const planRows = await sql`
        SELECT COALESCE(max_branches, 1)::int AS max_branches
        FROM saas_plans
        WHERE id = ${req.plan_id}
        LIMIT 1
      `;
      if (planRows[0]) {
        maxBranches = Math.max(1, Number(planRows[0].max_branches || 1));
      }
    }

    const cycle = String(req.billing_cycle || "monthly").toLowerCase();
    const daysToAdd = cycle === "annual" ? 365 : 30;
    const baseMs =
      req.current_plan_expires_at &&
      new Date(req.current_plan_expires_at).getTime() > Date.now()
        ? new Date(req.current_plan_expires_at).getTime()
        : Date.now();
    const nextExpiresAt = new Date(
      baseMs + daysToAdd * 24 * 60 * 60 * 1000
    ).toISOString();

    await sql`
      UPDATE app_users
      SET
        subscription_status = 'active',
        account_status = 'active',
        plan_code = ${String(req.plan_code || "plan")},
        plan_name = ${String(req.plan_name || "Plan Activo")},
        billing_cycle = ${cycle},
        plan_expires_at = ${nextExpiresAt},
        max_branches = ${maxBranches}
      WHERE id = ${req.user_id}
    `;

    await sql`
      UPDATE subscription_requests
      SET
        status = 'approved',
        admin_note = ${adminNote || "Pago verificado y plan activado."},
        reviewed_by = ${admin.numericId},
        reviewed_at = NOW()
      WHERE id = ${requestId}
    `;

    await sql`
      INSERT INTO admin_payments (
        user_id, plan_name, amount, currency, payment_method,
        status, note, billing_cycle, request_id, user_email, business_name
      )
      VALUES (
        ${req.user_id},
        ${String(req.plan_name || "Plan")},
        ${Number(req.amount || 0)},
        'BOB',
        ${String(req.payment_method || "QR")},
        'approved',
        ${adminNote || `Solicitud #${requestId} aprobada (${daysToAdd} días)`},
        ${cycle},
        ${requestId},
        ${String(req.user_email || "")},
        ${String(req.business_name || "")}
      )
    `;

    return Response.json({ ok: true, status: "approved", nextExpiresAt });
  } catch (error) {
    console.error("Error PATCH /api/admin/requests:", error);
    return Response.json(
      { error: "No se pudo procesar la solicitud." },
      { status: 500 }
    );
  }
}

// ── REGISTRAR PAGO MANUAL Y ACTIVAR PLAN A UN USUARIO POR CORREO ──
export async function POST(request: Request) {
  const admin = await getSuperAdminUser(request);
  if (!admin) {
    return Response.json({ error: "No autorizado." }, { status: 403 });
  }

  try {
    await ensurePosSchema();
    const body = await request.json();
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const planId = Number(body?.planId || 0);
    const billingCycle = body?.billingCycle === "annual" ? "annual" : "monthly";
    const paymentMethod =
      typeof body?.paymentMethod === "string" && body.paymentMethod.trim()
        ? body.paymentMethod.trim()
        : "QR";
    const note = typeof body?.note === "string" ? body.note.trim() : "";

    if (!email) {
      return Response.json(
        { error: "Escribe el correo del usuario." },
        { status: 400 }
      );
    }

    const userRows = await sql`
      SELECT id, email, business_name, plan_expires_at
      FROM app_users
      WHERE LOWER(email) = ${email}
      LIMIT 1
    `;
    const user = userRows[0];
    if (!user) {
      return Response.json(
        { error: "No existe un usuario registrado con ese correo." },
        { status: 404 }
      );
    }

    const planRows = await sql`
      SELECT id, code, name, price_monthly, price_annual, COALESCE(max_branches, 1)::int AS max_branches
      FROM saas_plans
      WHERE id = ${planId}
      LIMIT 1
    `;
    const plan = planRows[0];
    if (!plan) {
      return Response.json(
        { error: "Selecciona un plan válido." },
        { status: 400 }
      );
    }

    const defaultAmount =
      billingCycle === "annual"
        ? Number(plan.price_annual || 0)
        : Number(plan.price_monthly || 0);
    const amount =
      body?.amount !== undefined && body?.amount !== ""
        ? Math.max(0, Number(body.amount))
        : defaultAmount;

    const daysToAdd = billingCycle === "annual" ? 365 : 30;
    const baseMs =
      user.plan_expires_at &&
      new Date(user.plan_expires_at).getTime() > Date.now()
        ? new Date(user.plan_expires_at).getTime()
        : Date.now();
    const nextExpiresAt = new Date(
      baseMs + daysToAdd * 24 * 60 * 60 * 1000
    ).toISOString();

    await sql`
      UPDATE app_users
      SET
        subscription_status = 'active',
        account_status = 'active',
        plan_code = ${String(plan.code)},
        plan_name = ${String(plan.name)},
        billing_cycle = ${billingCycle},
        plan_expires_at = ${nextExpiresAt},
        max_branches = ${Math.max(1, Number(plan.max_branches || 1))}
      WHERE id = ${user.id}
    `;

    await sql`
      INSERT INTO admin_payments (
        user_id, plan_name, amount, currency, payment_method,
        status, note, billing_cycle, user_email, business_name
      )
      VALUES (
        ${user.id},
        ${String(plan.name)},
        ${amount},
        'BOB',
        ${paymentMethod},
        'approved',
        ${note || `Activación manual (${daysToAdd} días)`},
        ${billingCycle},
        ${String(user.email)},
        ${String(user.business_name || "")}
      )
    `;

    return Response.json({ ok: true, nextExpiresAt });
  } catch (error) {
    console.error("Error POST /api/admin/requests:", error);
    return Response.json(
      { error: "No se pudo registrar el pago manual." },
      { status: 500 }
    );
  }
}