import sql, { getSuperAdminUser } from "@/app/api/utils/sql";

export async function GET(request: Request) {
  try {
    const admin = await getSuperAdminUser(request);
    if (!admin) {
      return Response.json({ error: "Acceso denegado" }, { status: 403 });
    }

    const tz = "America/La_Paz";

    let userStats = {
      total_users: 0,
      active_users: 0,
      inactive_15d_users: 0,
      suspended_users: 0,
      new_today: 0,
    };

    try {
      const rows = await sql`
        SELECT
          COUNT(*)::int AS total_users,
          COUNT(
            CASE
              WHEN COALESCE(account_status, 'active') != 'suspended'
               AND COALESCE(last_active_at, created_at, NOW()) >= NOW() - INTERVAL '15 days'
              THEN 1
            END
          )::int AS active_users,
          COUNT(
            CASE
              WHEN COALESCE(account_status, 'active') != 'suspended'
               AND COALESCE(last_active_at, created_at, NOW()) < NOW() - INTERVAL '15 days'
              THEN 1
            END
          )::int AS inactive_15d_users,
          COUNT(
            CASE
              WHEN COALESCE(account_status, 'active') = 'suspended'
              THEN 1
            END
          )::int AS suspended_users,
          COUNT(
            CASE
              WHEN TO_CHAR(COALESCE(created_at, NOW())::timestamptz AT TIME ZONE ${tz}, 'YYYY-MM-DD')
                 = TO_CHAR(NOW() AT TIME ZONE ${tz}, 'YYYY-MM-DD')
              THEN 1
            END
          )::int AS new_today
        FROM app_users
      `;
      if (rows[0]) userStats = rows[0];
    } catch (e) {
      console.error("Error stats usuarios admin:", e);
    }

    let revenue = {
      today: 0,
      month: 0,
      total: 0,
      payments_count: 0,
      pending_payments: 0,
    };

    try {
      const revRows = await sql`
        SELECT
          COALESCE(
            SUM(
              CASE
                WHEN LOWER(COALESCE(status, 'approved')) = 'approved'
                 AND TO_CHAR(created_at::timestamptz AT TIME ZONE ${tz}, 'YYYY-MM-DD')
                   = TO_CHAR(NOW() AT TIME ZONE ${tz}, 'YYYY-MM-DD')
                THEN amount ELSE 0
              END
            ), 0
          )::float AS today,
          COALESCE(
            SUM(
              CASE
                WHEN LOWER(COALESCE(status, 'approved')) = 'approved'
                 AND TO_CHAR(created_at::timestamptz AT TIME ZONE ${tz}, 'YYYY-MM')
                   = TO_CHAR(NOW() AT TIME ZONE ${tz}, 'YYYY-MM')
                THEN amount ELSE 0
              END
            ), 0
          )::float AS month,
          COALESCE(
            SUM(
              CASE
                WHEN LOWER(COALESCE(status, 'approved')) = 'approved'
                THEN amount ELSE 0
              END
            ), 0
          )::float AS total,
          COUNT(CASE WHEN LOWER(COALESCE(status, 'approved')) = 'approved' THEN 1 END)::int AS payments_count,
          COUNT(CASE WHEN LOWER(COALESCE(status, '')) = 'pending' THEN 1 END)::int AS pending_payments
        FROM admin_payments
      `;
      if (revRows[0]) revenue = revRows[0];
    } catch {}

    // Últimos registros (SIN password_hash jamás)
    let recentUsers: any[] = [];
    try {
      recentUsers = await sql`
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
          last_active_at
        FROM app_users
        ORDER BY id DESC
        LIMIT 6
      `;
    } catch {}

    return Response.json(
      {
        userStats,
        revenue,
        recentUsers,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Error en GET /api/admin/overview:", error);
    return Response.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}