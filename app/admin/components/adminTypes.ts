export const LOGO_IMAGE_URL =
  "/anything-uploads/c7a0a2d6-f886-497e-8606-21429fee7607.jpg";

export const PAGE_LIMIT = 20;

export type AdminTab =
  | "ingresos"
  | "usuarios"
  | "planes"
  | "pos_ventas"
  | "solicitudes"
  | "pagos"
  | "soporte"
  | "config";

export type UserStatusFilter = "all" | "active" | "inactive15" | "suspended";

export interface BrainFeatureDef {
  id: string;
  label: string;
  description: string;
}

export type BrainFeatureCatalog = Record<string, BrainFeatureDef[]>;
export type BrainModuleFeaturesMap = Record<string, Record<string, boolean>>;

export interface BrainModule {
  id: string;
  label: string;
  description: string;
  category: "nucleo" | "operativo" | "expansion";
  iconKey: string;
  isCore: boolean;
  isImplemented: boolean;
  sortOrder: number;
}

export interface BrainSector {
  id: string;
  label: string;
  shortDesc: string;
  badge: string;
  imageUrl: string;
  highlights: string[];
  gradientFallback: string;
  enabledModules: string[];
  moduleFeatures: BrainModuleFeaturesMap;
  isActive: boolean;
  sortOrder: number;
}

export interface AdminUserRow {
  id: number;
  email: string;
  fullName: string;
  businessName: string;
  role: string;
  accountStatus: string;
  planName: string;
  createdAt: string | null;
  lastActiveAt: string | null;
  daysInactive: number;
  activityStatus: "active" | "inactive_15d" | "suspended";
}

export interface EmailQuotaInfo {
  sentToday: number;
  registerToday: number;
  resetToday: number;
  limit: number;
  remaining: number;
}

export interface RecentUser {
  id: number;
  email: string;
  first_name?: string;
  last_name?: string;
  business_name?: string;
  created_at?: string | null;
}

export interface OverviewData {
  userStats: {
    total_users: number;
    active_users: number;
    inactive_15d_users: number;
    suspended_users: number;
    new_today: number;
  };
  revenue: {
    today: number;
    month: number;
    total: number;
    payments_count: number;
    pending_payments: number;
  };
  recentUsers: RecentUser[];
}

export interface SaasSettings {
  trialEnabled: boolean;
  defaultTrialDays: number;
  paymentQrUrl: string;
  paymentBankInfo: string;
  supportWhatsapp: string;
  paymentMethods?: any[];
}

export interface SaasPlan {
  id: number;
  code: string;
  name: string;
  description: string;
  priceMonthly: number;
  priceAnnual: number;
  currency: string;
  maxBranches: number;
  features: string[];
  isHighlighted: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface SubscriptionRequestRow {
  id: number;
  userId: number;
  planId: number | null;
  planCode: string;
  planName: string;
  billingCycle: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  receiptUrl: string;
  userNote: string;
  status: string;
  adminNote: string;
  reviewedAt: string | null;
  createdAt: string | null;
  userEmail: string;
  userName: string;
  businessName: string;
  businessType: string;
}

export interface PaymentRow {
  id: number;
  userId: number | null;
  planName: string;
  planCode: string;
  billingCycle: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  status: string;
  note: string;
  receiptUrl: string;
  createdAt: string | null;
  userEmail: string;
  userName: string;
  businessName: string;
}

export function fmtMoney(val: number): string {
  return `Bs. ${Number(val || 0).toLocaleString("es", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function fmtDate(iso?: string | null): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("es-BO", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "—";
  }
}

export async function compressImageToWebP(
  file: File,
  maxDim = 640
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
          reject(new Error("Error al procesar imagen."));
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