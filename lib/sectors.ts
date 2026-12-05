export interface SectorOption {
  id: string;
  label: string;
  shortDesc: string;
  badge: string;
  imageUrl: string;
  highlights: string[];
  gradientFallback: string;
  enabledModules?: string[];
  isActive?: boolean;
}

export const SECTORS_LIST: SectorOption[] = [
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
  },
];

export function resolveSectorOption(
  sectorId?: string | null,
  customList?: SectorOption[] | null
): SectorOption | null {
  if (!sectorId) return null;
  const clean = sectorId.toLowerCase().trim();
  const source =
    Array.isArray(customList) && customList.length > 0
      ? customList
      : SECTORS_LIST;
  const found = source.find((s) => s.id === clean);
  if (found) return found;
  return SECTORS_LIST.find((s) => s.id === clean) || null;
}

export function resolveSectorLabel(
  sectorId?: string | null,
  customList?: SectorOption[] | null
): string {
  const found = resolveSectorOption(sectorId, customList);
  if (found) return found.label;
  if (!sectorId) return "Sin rubro";
  return sectorId.charAt(0).toUpperCase() + sectorId.slice(1);
}

export function getSectorOption(sectorId?: string | null): SectorOption | null {
  return resolveSectorOption(sectorId, SECTORS_LIST);
}

export function getSectorLabel(sectorId?: string | null): string {
  return resolveSectorLabel(sectorId, SECTORS_LIST);
}

export async function compressReceiptToWebP(
  file: File,
  maxDim = 960
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Archivo de imagen inválido."));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("No se pudo procesar la imagen."));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/webp", 0.78));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}