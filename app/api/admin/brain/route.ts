import sql, { ensurePosSchema, getSuperAdminUser } from "@/app/api/utils/sql";

const responseHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

const CORE_MODULE_IDS = ["inicio", "ajustes", "planes"] as const;

const DEFAULT_MODULES = [
  {
    id: "inicio",
    label: "Inicio",
    description: "Resumen diario en vivo, turno de caja y actividad.",
    category: "nucleo",
    iconKey: "home",
    isCore: true,
    isImplemented: true,
    sortOrder: 1,
  },
  {
    id: "ventas",
    label: "Ventas (POS)",
    description: "Cobro rápido en mostrador, mesas, llevar y delivery.",
    category: "operativo",
    iconKey: "store",
    isCore: false,
    isImplemented: true,
    sortOrder: 2,
  },
  {
    id: "inventario",
    label: "Inventario",
    description: "Catálogo de productos, precios, categorías y stock.",
    category: "operativo",
    iconKey: "package",
    isCore: false,
    isImplemented: true,
    sortOrder: 3,
  },
  {
    id: "cocina",
    label: "Cocina",
    description: "Monitor de comandas en tiempo real para preparación.",
    category: "operativo",
    iconKey: "utensils",
    isCore: false,
    isImplemented: true,
    sortOrder: 4,
  },
  {
    id: "recibos",
    label: "Recibos",
    description: "Diseño personalizado e impresión térmica 58/80 mm.",
    category: "operativo",
    iconKey: "receipt",
    isCore: false,
    isImplemented: true,
    sortOrder: 5,
  },
  {
    id: "finanzas",
    label: "Finanzas",
    description: "Arqueos de caja, balance diario y control de gastos.",
    category: "operativo",
    iconKey: "line_chart",
    isCore: false,
    isImplemented: true,
    sortOrder: 6,
  },
  {
    id: "compras",
    label: "Compras y Costos",
    description: "Insumos, proveedores, cajas/basquetas y recetas.",
    category: "operativo",
    iconKey: "trending_down",
    isCore: false,
    isImplemented: true,
    sortOrder: 7,
  },
  {
    id: "equipo",
    label: "Equipo",
    description: "Empleados, roles con PIN de 4 dígitos y turnos.",
    category: "operativo",
    iconKey: "users",
    isCore: false,
    isImplemented: true,
    sortOrder: 8,
  },
  {
    id: "administrador",
    label: "Administrador",
    description:
      "Acceso exclusivo del dueño: cuenta, sucursales y finanzas globales.",
    category: "operativo",
    iconKey: "layers",
    isCore: false,
    isImplemented: true,
    sortOrder: 9,
  },
  {
    id: "ajustes",
    label: "Ajustes",
    description: "País, moneda, horario oficial y configuración.",
    category: "nucleo",
    iconKey: "settings",
    isCore: true,
    isImplemented: true,
    sortOrder: 10,
  },
  {
    id: "planes",
    label: "Planes",
    description: "Suscripción mensual/anual y envío de comprobantes.",
    category: "nucleo",
    iconKey: "crown",
    isCore: true,
    isImplemented: true,
    sortOrder: 11,
  },
];

const FOOD_MODULES = [
  "inicio",
  "ventas",
  "inventario",
  "cocina",
  "recibos",
  "finanzas",
  "compras",
  "equipo",
  "administrador",
  "ajustes",
  "planes",
];

const RETAIL_MODULES = [
  "inicio",
  "ventas",
  "inventario",
  "recibos",
  "finanzas",
  "compras",
  "equipo",
  "administrador",
  "ajustes",
  "planes",
];

const DEFAULT_SECTORS = [
  {
    id: "cafeteria",
    label: "Cafetería",
    shortDesc:
      "Café de especialidad, repostería, combos rápidos y pedidos para mesa o llevar.",
    badge: "Bebidas y Café",
    imageUrl:
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80",
    highlights: ["Mesas y Llevar", "Combos", "Caja rápida"],
    gradientFallback: "from-amber-900/90 via-stone-900 to-black",
    enabledModules: FOOD_MODULES,
    sortOrder: 1,
  },
  {
    id: "heladeria",
    label: "Heladería",
    shortDesc:
      "Sabores, copas, toppings, ventas por porción y control de stock diario.",
    badge: "Postres y Frío",
    imageUrl:
      "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=800&q=80",
    highlights: ["Porciones", "Toppings", "Recibos 58/80mm"],
    gradientFallback: "from-pink-900/80 via-fuchsia-950 to-black",
    enabledModules: FOOD_MODULES,
    sortOrder: 2,
  },
  {
    id: "salteneria",
    label: "Salteñería",
    shortDesc:
      "Horneado por tandas, pedidos ágiles en mostrador, mesas y delivery.",
    badge: "Comida Rápida",
    imageUrl:
      "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80",
    highlights: ["Cocina", "Mostrador", "Delivery"],
    gradientFallback: "from-orange-900/85 via-amber-950 to-black",
    enabledModules: FOOD_MODULES,
    sortOrder: 3,
  },
  {
    id: "polleria",
    label: "Pollería",
    shortDesc:
      "Porciones, cuartos, combos familiares, monitor de cocina y repartidores.",
    badge: "Restaurante",
    imageUrl:
      "https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=800&q=80",
    highlights: ["Monitor Cocina", "Combos", "Repartidores"],
    gradientFallback: "from-red-900/85 via-orange-950 to-black",
    enabledModules: FOOD_MODULES,
    sortOrder: 4,
  },
  {
    id: "almacen",
    label: "Almacén",
    shortDesc:
      "Abarrotes, ventas al detalle, control de existencias y cierre de caja diario.",
    badge: "Comercio",
    imageUrl:
      "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80",
    highlights: ["Stock en vivo", "Ventas rápidas", "Arqueos"],
    gradientFallback: "from-emerald-900/85 via-slate-900 to-black",
    enabledModules: RETAIL_MODULES,
    sortOrder: 5,
  },
  {
    id: "farmacia",
    label: "Farmacia",
    shortDesc:
      "Medicamentos, unidades o cajas, inventario controlado y caja por turno.",
    badge: "Salud",
    imageUrl:
      "https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=800&q=80",
    highlights: ["Inventario", "Cajas y Unidades", "Turnos"],
    gradientFallback: "from-teal-900/85 via-cyan-950 to-black",
    enabledModules: RETAIL_MODULES,
    sortOrder: 6,
  },
  {
    id: "micromercado",
    label: "Micromercado",
    shortDesc:
      "Productos variados de alta rotación, cobro ágil y control de proveedores.",
    badge: "Retail",
    imageUrl:
      "https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=800&q=80",
    highlights: ["Alta rotación", "Compras", "Finanzas"],
    gradientFallback: "from-blue-900/85 via-slate-900 to-black",
    enabledModules: RETAIL_MODULES,
    sortOrder: 7,
  },
  {
    id: "veterinaria",
    label: "Veterinaria",
    shortDesc:
      "Alimentos, accesorios, medicamentos y cobro de servicios veterinarios.",
    badge: "Mascotas",
    imageUrl:
      "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=800&q=80",
    highlights: ["Productos", "Servicios", "Control diario"],
    gradientFallback: "from-indigo-900/85 via-slate-900 to-black",
    enabledModules: RETAIL_MODULES,
    sortOrder: 8,
  },
];

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: responseHeaders });
}

async function runSafe(promise: Promise<unknown>) {
  try {
    await promise;
  } catch {}
}

function parseStringArray(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((x) => String(x || "").trim()).filter(Boolean);
  }
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((x) => String(x || "").trim()).filter(Boolean);
      }
    } catch {}
  }
  return [];
}

function slugifyId(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 36);
}

function enforceCoreModules(list: string[]): string[] {
  const unique = new Set<string>(
    list.map((m) => m.toLowerCase().trim()).filter(Boolean)
  );
  for (const core of CORE_MODULE_IDS) {
    unique.add(core);
  }
  return Array.from(unique);
}

async function ensureBrainSchema() {
  await runSafe(ensurePosSchema());

  await runSafe(sql`
    CREATE TABLE IF NOT EXISTS pos_modules_catalog (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      description TEXT DEFAULT '',
      category TEXT DEFAULT 'operativo',
      icon_key TEXT DEFAULT 'package',
      is_core BOOLEAN DEFAULT FALSE,
      is_implemented BOOLEAN DEFAULT TRUE,
      sort_order INTEGER DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  await runSafe(sql`
    CREATE TABLE IF NOT EXISTS pos_sectors (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      short_desc TEXT DEFAULT '',
      badge TEXT DEFAULT 'Negocio',
      image_url TEXT DEFAULT '',
      highlights JSONB DEFAULT '[]'::jsonb,
      gradient_fallback TEXT DEFAULT 'from-emerald-900/85 via-slate-900 to-black',
      enabled_modules JSONB DEFAULT '[]'::jsonb,
      is_active BOOLEAN DEFAULT TRUE,
      sort_order INTEGER DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  // Sembrar catálogo base si está vacío
  try {
    const countMod =
      await sql`SELECT COUNT(*)::int AS total FROM pos_modules_catalog`;
    if (Number(countMod[0]?.total || 0) === 0) {
      for (const m of DEFAULT_MODULES) {
        await runSafe(sql`
          INSERT INTO pos_modules_catalog (
            id, label, description, category, icon_key, is_core, is_implemented, sort_order
          )
          VALUES (
            ${m.id}, ${m.label}, ${m.description}, ${m.category},
            ${m.iconKey}, ${m.isCore}, ${m.isImplemented}, ${m.sortOrder}
          )
          ON CONFLICT (id) DO NOTHING
        `);
      }
    } else {
      // Migración única: agregar el nuevo módulo "administrador" y activarlo inicialmente en los rubros existentes
      const adminMod = await sql`
        SELECT id FROM pos_modules_catalog WHERE id = 'administrador' LIMIT 1
      `;
      if (adminMod.length === 0) {
        await runSafe(
          sql`UPDATE pos_modules_catalog SET sort_order = 10 WHERE id = 'ajustes'`
        );
        await runSafe(
          sql`UPDATE pos_modules_catalog SET sort_order = 11 WHERE id = 'planes'`
        );
        await runSafe(sql`
          INSERT INTO pos_modules_catalog (
            id, label, description, category, icon_key, is_core, is_implemented, sort_order
          )
          VALUES (
            'administrador',
            'Administrador',
            'Acceso exclusivo del dueño: cuenta, sucursales y finanzas globales.',
            'operativo',
            'layers',
            FALSE,
            TRUE,
            9
          )
          ON CONFLICT (id) DO NOTHING
        `);

        const existingSectors =
          await sql`SELECT id, enabled_modules FROM pos_sectors`;
        for (const row of existingSectors) {
          const currentMods = parseStringArray(row.enabled_modules);
          if (!currentMods.includes("administrador")) {
            const nextMods = enforceCoreModules([
              ...currentMods,
              "administrador",
            ]);
            await runSafe(sql`
              UPDATE pos_sectors
              SET enabled_modules = ${JSON.stringify(nextMods)}
              WHERE id = ${row.id}
            `);
          }
        }
      }
    }
  } catch {}

  try {
    const countSec = await sql`SELECT COUNT(*)::int AS total FROM pos_sectors`;
    if (Number(countSec[0]?.total || 0) === 0) {
      for (const s of DEFAULT_SECTORS) {
        await runSafe(sql`
          INSERT INTO pos_sectors (
            id, label, short_desc, badge, image_url, highlights,
            gradient_fallback, enabled_modules, is_active, sort_order
          )
          VALUES (
            ${s.id}, ${s.label}, ${s.shortDesc}, ${s.badge}, ${s.imageUrl},
            ${JSON.stringify(s.highlights)}, ${s.gradientFallback},
            ${JSON.stringify(s.enabledModules)}, TRUE, ${s.sortOrder}
          )
          ON CONFLICT (id) DO NOTHING
        `);
      }
    }
  } catch {}
}

async function fetchBrainState() {
  const modRows = await sql`
    SELECT id, label, description, category, icon_key, is_core, is_implemented, sort_order
    FROM pos_modules_catalog
    ORDER BY COALESCE(sort_order, 0) ASC, id ASC
  `;

  const secRows = await sql`
    SELECT
      id, label, short_desc, badge, image_url, highlights,
      gradient_fallback, enabled_modules, is_active, sort_order
    FROM pos_sectors
    ORDER BY COALESCE(sort_order, 0) ASC, id ASC
  `;

  const modules = modRows.map((m: any) => ({
    id: String(m.id),
    label: String(m.label || m.id),
    description: String(m.description || ""),
    category: String(m.category || "operativo") as
      | "nucleo"
      | "operativo"
      | "expansion",
    iconKey: String(m.icon_key || "package"),
    isCore: Boolean(m.is_core),
    isImplemented:
      m.is_implemented === null || m.is_implemented === undefined
        ? true
        : Boolean(m.is_implemented),
    sortOrder: Number(m.sort_order || 0),
  }));

  const sectors = secRows.map((s: any) => ({
    id: String(s.id),
    label: String(s.label || s.id),
    shortDesc: String(s.short_desc || ""),
    badge: String(s.badge || "Negocio"),
    imageUrl: String(s.image_url || ""),
    highlights: parseStringArray(s.highlights),
    gradientFallback: String(
      s.gradient_fallback || "from-emerald-900/85 via-slate-900 to-black"
    ),
    enabledModules: enforceCoreModules(parseStringArray(s.enabled_modules)),
    isActive:
      s.is_active === null || s.is_active === undefined
        ? true
        : Boolean(s.is_active),
    sortOrder: Number(s.sort_order || 0),
  }));

  return { modules, sectors };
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

    await ensureBrainSchema();
    const state = await fetchBrainState();
    return Response.json(state, { headers: responseHeaders });
  } catch (error) {
    console.error("Error GET /api/admin/brain:", error);
    return Response.json(
      {
        error: "No se pudo cargar el Cerebro POS.",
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

    await ensureBrainSchema();
    const body = await request.json();
    const action = typeof body?.action === "string" ? body.action : "";

    if (action === "save_circuit") {
      const sectorId =
        typeof body?.sectorId === "string"
          ? body.sectorId.trim().toLowerCase()
          : "";
      const rawModules = Array.isArray(body?.enabledModules)
        ? body.enabledModules.map((x: unknown) => String(x || ""))
        : [];

      if (!sectorId) {
        return Response.json(
          { error: "Selecciona un rubro válido." },
          { status: 400, headers: responseHeaders }
        );
      }

      const safeModules = enforceCoreModules(rawModules);

      const updated = await sql`
        UPDATE pos_sectors
        SET
          enabled_modules = ${JSON.stringify(safeModules)},
          updated_at = NOW()
        WHERE id = ${sectorId}
        RETURNING id, label
      `;

      if (updated.length === 0) {
        return Response.json(
          { error: "No se encontró el rubro en el Cerebro." },
          { status: 404, headers: responseHeaders }
        );
      }

      const state = await fetchBrainState();
      return Response.json(
        {
          ok: true,
          message: `Circuito de "${updated[0].label}" guardado correctamente.`,
          ...state,
        },
        { headers: responseHeaders }
      );
    }

    if (action === "save_sector") {
      const existingId =
        typeof body?.id === "string" ? body.id.trim().toLowerCase() : "";
      const label = typeof body?.label === "string" ? body.label.trim() : "";
      const shortDesc =
        typeof body?.shortDesc === "string"
          ? body.shortDesc.trim().slice(0, 260)
          : "";
      const badge =
        typeof body?.badge === "string" && body.badge.trim()
          ? body.badge.trim().slice(0, 40)
          : "Negocio";
      const imageUrl =
        typeof body?.imageUrl === "string" ? body.imageUrl.trim() : "";
      const highlights: string[] = Array.isArray(body?.highlights)
        ? body.highlights
            .map((h: unknown) => String(h || "").trim())
            .filter(Boolean)
            .slice(0, 4)
        : [];
      const isActive =
        body?.isActive === undefined ? true : Boolean(body.isActive);
      const rawModules = Array.isArray(body?.enabledModules)
        ? body.enabledModules.map((x: unknown) => String(x || ""))
        : RETAIL_MODULES;
      const safeModules = enforceCoreModules([...rawModules, "administrador"]);

      if (!label || label.length < 2) {
        return Response.json(
          {
            error: "Escribe un nombre válido para el rubro (mínimo 2 letras).",
          },
          { status: 400, headers: responseHeaders }
        );
      }

      if (imageUrl.length > 600_000) {
        return Response.json(
          {
            error:
              "La imagen es muy pesada. Usa una foto más ligera o un enlace.",
          },
          { status: 400, headers: responseHeaders }
        );
      }

      if (existingId) {
        await sql`
          UPDATE pos_sectors
          SET
            label = ${label},
            short_desc = ${shortDesc},
            badge = ${badge},
            image_url = ${imageUrl},
            highlights = ${JSON.stringify(highlights)},
            is_active = ${isActive},
            updated_at = NOW()
          WHERE id = ${existingId}
        `;
        const state = await fetchBrainState();
        return Response.json(
          {
            ok: true,
            sectorId: existingId,
            message: `Rubro "${label}" actualizado.`,
            ...state,
          },
          { headers: responseHeaders }
        );
      }

      let newId = slugifyId(label);
      if (!newId) newId = `pos_${Date.now()}`;
      const dup =
        await sql`SELECT id FROM pos_sectors WHERE id = ${newId} LIMIT 1`;
      if (dup.length > 0) {
        newId = `${newId}_${Date.now().toString().slice(-3)}`;
      }

      const maxSortRows =
        await sql`SELECT COALESCE(MAX(sort_order), 0)::int AS max_sort FROM pos_sectors`;
      const nextSort = Number(maxSortRows[0]?.max_sort || 0) + 1;

      await sql`
        INSERT INTO pos_sectors (
          id, label, short_desc, badge, image_url, highlights,
          gradient_fallback, enabled_modules, is_active, sort_order
        )
        VALUES (
          ${newId}, ${label}, ${shortDesc}, ${badge}, ${imageUrl},
          ${JSON.stringify(
            highlights
          )}, 'from-emerald-900/85 via-slate-900 to-black',
          ${JSON.stringify(safeModules)}, ${isActive}, ${nextSort}
        )
      `;

      const state = await fetchBrainState();
      return Response.json(
        {
          ok: true,
          sectorId: newId,
          message: `Nuevo POS "${label}" creado y conectado al Cerebro.`,
          ...state,
        },
        { headers: responseHeaders }
      );
    }

    if (action === "toggle_sector") {
      const sectorId =
        typeof body?.sectorId === "string"
          ? body.sectorId.trim().toLowerCase()
          : "";
      const isActive = Boolean(body?.isActive);
      if (!sectorId) {
        return Response.json(
          { error: "Rubro inválido." },
          { status: 400, headers: responseHeaders }
        );
      }

      await sql`
        UPDATE pos_sectors
        SET is_active = ${isActive}, updated_at = NOW()
        WHERE id = ${sectorId}
      `;
      const state = await fetchBrainState();
      return Response.json(
        {
          ok: true,
          message: isActive
            ? "Rubro visible para los clientes."
            : "Rubro ocultado del selector de nuevos clientes.",
          ...state,
        },
        { headers: responseHeaders }
      );
    }

    if (action === "delete_sector") {
      const sectorId =
        typeof body?.sectorId === "string"
          ? body.sectorId.trim().toLowerCase()
          : "";
      const countActive =
        await sql`SELECT COUNT(*)::int AS total FROM pos_sectors`;
      if (Number(countActive[0]?.total || 0) <= 1) {
        return Response.json(
          { error: "Debe quedar al menos un POS activo en el sistema." },
          { status: 400, headers: responseHeaders }
        );
      }

      await sql`DELETE FROM pos_sectors WHERE id = ${sectorId}`;
      const state = await fetchBrainState();
      return Response.json(
        { ok: true, message: "POS eliminado del Cerebro.", ...state },
        { headers: responseHeaders }
      );
    }

    if (action === "save_module") {
      const label = typeof body?.label === "string" ? body.label.trim() : "";
      const description =
        typeof body?.description === "string"
          ? body.description.trim().slice(0, 180)
          : "";
      const iconKey =
        typeof body?.iconKey === "string" && body.iconKey.trim()
          ? body.iconKey.trim().toLowerCase()
          : "sparkles";

      if (!label || label.length < 2) {
        return Response.json(
          { error: "Escribe un nombre válido para el módulo." },
          { status: 400, headers: responseHeaders }
        );
      }

      let modId = slugifyId(label);
      if (!modId) modId = `mod_${Date.now()}`;
      const dup =
        await sql`SELECT id FROM pos_modules_catalog WHERE id = ${modId} LIMIT 1`;
      if (dup.length > 0) {
        modId = `${modId}_${Date.now().toString().slice(-3)}`;
      }

      const maxSortRows =
        await sql`SELECT COALESCE(MAX(sort_order), 11)::int AS max_sort FROM pos_modules_catalog`;
      const nextSort = Number(maxSortRows[0]?.max_sort || 11) + 1;

      await sql`
        INSERT INTO pos_modules_catalog (
          id, label, description, category, icon_key, is_core, is_implemented, sort_order
        )
        VALUES (
          ${modId}, ${label}, ${description}, 'expansion', ${iconKey}, FALSE, FALSE, ${nextSort}
        )
      `;

      const state = await fetchBrainState();
      return Response.json(
        {
          ok: true,
          moduleId: modId,
          message: `Módulo "${label}" registrado en el Cerebro.`,
          ...state,
        },
        { headers: responseHeaders }
      );
    }

    if (action === "delete_module") {
      const moduleId =
        typeof body?.moduleId === "string"
          ? body.moduleId.trim().toLowerCase()
          : "";
      const rows = await sql`
        SELECT id, is_core, category FROM pos_modules_catalog WHERE id = ${moduleId} LIMIT 1
      `;
      const mod = rows[0];
      if (!mod) {
        return Response.json(
          { error: "Módulo no encontrado." },
          { status: 404, headers: responseHeaders }
        );
      }
      if (Boolean(mod.is_core) || String(mod.category) !== "expansion") {
        return Response.json(
          {
            error:
              "Los módulos base del sistema no se pueden eliminar, solo desconectar.",
          },
          { status: 400, headers: responseHeaders }
        );
      }

      await sql`DELETE FROM pos_modules_catalog WHERE id = ${moduleId}`;
      const state = await fetchBrainState();
      return Response.json(
        { ok: true, message: "Módulo de expansión eliminado.", ...state },
        { headers: responseHeaders }
      );
    }

    return Response.json(
      { error: "Acción no reconocida." },
      { status: 400, headers: responseHeaders }
    );
  } catch (error) {
    console.error("Error POST /api/admin/brain:", error);
    return Response.json(
      {
        error:
          error instanceof Error
            ? `No se pudo guardar en el Cerebro: ${error.message}`
            : "Error al guardar en el Cerebro.",
      },
      { status: 500, headers: responseHeaders }
    );
  }
}