import sql, { getSuperAdminUser } from "@/app/api/utils/sql";

export async function GET(request: Request) {
  try {
    const admin = await getSuperAdminUser(request);
    if (!admin) {
      return Response.json({ error: "Acceso denegado" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || "").trim();
    const status = (searchParams.get("status") || "all").trim();
    const page = Math.max(
      1,
      parseInt(searchParams.get("page") || "1", 10) || 1
    );
    const limit = Math.min(
      50,
      Math.max(5, parseInt(searchParams.get("limit") || "20", 10) || 20)
    );
    const offset = (page - 1) * limit;
    const searchPattern = search ? `%${search}%` : "";

    const countRows = await sql`
      SELECT COUNT(*)::int AS total
      FROM app_users
      WHERE
        (
          ${searchPattern} = ''
          OR LOWER(COALESCE(email, '')) LIKE LOWER(${searchPattern})
          OR LOWER(COALESCE(first_name, '') || ' ' || COALESCE(last_name, '')) LIKE LOWER(${searchPattern})
          OR LOWER(COALESCE(business_name, '')) LIKE LOWER(${searchPattern})
        )
        AND (
          ${status} = 'all'
          OR (${status} = 'suspended' AND COALESCE(account_status, 'active') = 'suspended')
          OR (
            ${status} = 'inactive15'
            AND COALESCE(account_status, 'active') != 'suspended'
            AND COALESCE(last_active_at, created_at, NOW()) < NOW() - INTERVAL '15 days'
          )
          OR (
            ${status} = 'active'
            AND COALESCE(account_status, 'active') != 'suspended'
            AND COALESCE(last_active_at, created_at, NOW()) >= NOW() - INTERVAL '15 days'
          )
        )
    `;

    const total = Number(countRows[0]?.total || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    // NUNCA seleccionar password_hash ni datos sensibles encriptados
    const rows = await sql`
      SELECT
        id,
        email,
        COALESCE(first_name, '') AS first_name,
        COALESCE(last_name, '') AS last_name,
        COALESCE(business_name, '') AS business_name,
        COALESCE(role, 'owner') AS role,
        COALESCE(account_status, 'active') AS account_status,
        COALESCE(plan_name, 'Gratis') AS plan_name,
        created_at,
        COALESCE(last_active_at, created_at, NOW()) AS last_active_at,
        GREATEST(
          0,
          FLOOR(
            EXTRACT(EPOCH FROM (NOW() - COALESCE(last_active_at, created_at, NOW()))) / 86400
          )::int
        ) AS days_inactive
      FROM app_users
      WHERE
        (
          ${searchPattern} = ''
          OR LOWER(COALESCE(email, '')) LIKE LOWER(${searchPattern})
          OR LOWER(COALESCE(first_name, '') || ' ' || COALESCE(last_name, '')) LIKE LOWER(${searchPattern})
          OR LOWER(COALESCE(business_name, '')) LIKE LOWER(${searchPattern})
        )
        AND (
          ${status} = 'all'
          OR (${status} = 'suspended' AND COALESCE(account_status, 'active') = 'suspended')
          OR (
            ${status} = 'inactive15'
            AND COALESCE(account_status, 'active') != 'suspended'
            AND COALESCE(last_active_at, created_at, NOW()) < NOW() - INTERVAL '15 days'
          )
          OR (
            ${status} = 'active'
            AND COALESCE(account_status, 'active') != 'suspended'
            AND COALESCE(last_active_at, created_at, NOW()) >= NOW() - INTERVAL '15 days'
          )
        )
      ORDER BY
        CASE WHEN COALESCE(role, 'owner') = 'superadmin' THEN 0 ELSE 1 END ASC,
        id DESC
      LIMIT ${limit} OFFSET ${offset}
    `;

    const users = rows.map((u: any) => {
      const daysInactive = Number(u.days_inactive || 0);
      const isSuspended = String(u.account_status) === "suspended";
      const isInactive15 = !isSuspended && daysInactive >= 15;

      return {
        id: Number(u.id),
        email: String(u.email),
        fullName:
          [u.first_name, u.last_name].filter(Boolean).join(" ").trim() ||
          "Sin nombre",
        businessName: String(u.business_name || ""),
        role: String(u.role || "owner"),
        accountStatus: String(u.account_status || "active"),
        planName: String(u.plan_name || "Gratis"),
        createdAt: u.created_at,
        lastActiveAt: u.last_active_at,
        daysInactive,
        activityStatus: isSuspended
          ? "suspended"
          : isInactive15
          ? "inactive_15d"
          : "active",
      };
    });

    return Response.json(
      {
        users,
        pagination: {
          page,
          limit,
          total,
          totalPages,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Error en GET /api/admin/users:", error);
    return Response.json(
      { error: "Error al cargar usuarios" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await getSuperAdminUser(request);
    if (!admin) {
      return Response.json({ error: "Acceso denegado" }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const targetId = Number(body?.userId);
    const nextStatus =
      body?.accountStatus === "suspended" ? "suspended" : "active";

    if (!targetId || Number.isNaN(targetId)) {
      return Response.json({ error: "Usuario inválido." }, { status: 400 });
    }

    if (targetId === admin.numericId) {
      return Response.json(
        { error: "No puedes suspender tu propia cuenta de administrador." },
        { status: 400 }
      );
    }

    const targetRows = await sql`
      SELECT id, COALESCE(role, 'owner') AS role FROM app_users WHERE id = ${targetId} LIMIT 1
    `;
    if (!targetRows[0]) {
      return Response.json(
        { error: "Usuario no encontrado." },
        { status: 404 }
      );
    }
    if (String(targetRows[0].role) === "superadmin") {
      return Response.json(
        { error: "No se puede modificar otra cuenta Super Administrador." },
        { status: 403 }
      );
    }

    await sql`
      UPDATE app_users
      SET account_status = ${nextStatus}
      WHERE id = ${targetId}
    `;

    // Si se suspende, cerrar todas sus sesiones activas al instante
    if (nextStatus === "suspended") {
      try {
        await sql`DELETE FROM auth_sessions WHERE user_id = ${targetId}`;
      } catch {}
    }

    return Response.json({
      ok: true,
      userId: targetId,
      accountStatus: nextStatus,
    });
  } catch (error) {
    console.error("Error en PATCH /api/admin/users:", error);
    return Response.json(
      { error: "Error al actualizar el estado de la cuenta." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await getSuperAdminUser(request);
    if (!admin) {
      return Response.json({ error: "Acceso denegado" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const body = await request.json().catch(() => ({}));
    const targetId = Number(searchParams.get("id") || body?.userId);

    if (!targetId || Number.isNaN(targetId)) {
      return Response.json(
        { error: "ID de usuario inválido." },
        { status: 400 }
      );
    }

    if (targetId === admin.numericId) {
      return Response.json(
        { error: "No puedes eliminar tu propia cuenta de administrador." },
        { status: 400 }
      );
    }

    const targetRows = await sql`
      SELECT id, COALESCE(role, 'owner') AS role FROM app_users WHERE id = ${targetId} LIMIT 1
    `;
    if (!targetRows[0]) {
      return Response.json(
        { error: "Usuario no encontrado." },
        { status: 404 }
      );
    }
    if (String(targetRows[0].role) === "superadmin") {
      return Response.json(
        { error: "No se puede eliminar una cuenta Super Administrador." },
        { status: 403 }
      );
    }

    const uidStr = String(targetId);

    // Limpiar en cascada todos los registros aislados del negocio eliminado
    const cleanupQueries = [
      sql`DELETE FROM auth_sessions WHERE user_id = ${targetId}`,
      sql`DELETE FROM caja_sesiones WHERE user_id::text = ${uidStr}`,
      sql`DELETE FROM inventory_log WHERE user_id::text = ${uidStr}`,
      sql`DELETE FROM products WHERE user_id::text = ${uidStr}`,
      sql`DELETE FROM categories WHERE user_id::text = ${uidStr}`,
      sql`DELETE FROM empleados WHERE user_id::text = ${uidStr}`,
      sql`DELETE FROM turnos WHERE user_id::text = ${uidStr}`,
      sql`DELETE FROM mesas WHERE user_id::text = ${uidStr}`,
      sql`DELETE FROM repartidores WHERE user_id::text = ${uidStr}`,
      sql`DELETE FROM arqueos WHERE user_id::text = ${uidStr}`,
      sql`DELETE FROM pedido_items WHERE pedido_id IN (SELECT id FROM pedidos WHERE user_id::text = ${uidStr})`,
      sql`DELETE FROM pedidos WHERE user_id::text = ${uidStr}`,
      sql`DELETE FROM receipt_settings WHERE user_id::text = ${uidStr}`,
      sql`DELETE FROM user_settings WHERE user_id::text = ${uidStr}`,
    ];

    for (const q of cleanupQueries) {
      try {
        await q;
      } catch {
        // Ignorar si alguna tabla aún no fue creada para este usuario
      }
    }

    await sql`DELETE FROM app_users WHERE id = ${targetId}`;

    return Response.json({ ok: true, deletedUserId: targetId });
  } catch (error) {
    console.error("Error en DELETE /api/admin/users:", error);
    return Response.json(
      { error: "No se pudo eliminar la cuenta." },
      { status: 500 }
    );
  }
}