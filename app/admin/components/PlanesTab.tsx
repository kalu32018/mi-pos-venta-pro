"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Building2,
  Check,
  CreditCard,
  Edit3,
  Eye,
  Globe,
  Layers,
  Loader2,
  Lock,
  Plus,
  QrCode,
  RefreshCw,
  Save,
  Trash2,
  Unlock,
  Upload,
  X,
} from "lucide-react";
import {
  SaasPlan,
  SaasSettings,
  compressImageToWebP,
  fmtMoney,
} from "./adminTypes";

interface PaymentMethodConfig {
  id: string;
  label: string;
  countryCode: string;
  currency: string;
  accountInfo: string;
  qrUrl: string;
  isActive: boolean;
}

const DEFAULT_PAYMENT_METHODS: PaymentMethodConfig[] = [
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

const PAYMENT_PLACEHOLDERS: Record<string, string> = {
  bolivia:
    "Ej: Banco Unión · Cuenta: 100000123456 · Titular: KaluPOS Bolivia · Pago QR Simple",
  binance:
    "Ej: Binance Pay ID: 123456789 · Red TRC20/BEP20 · Correo Binance: pagos@kalupos.com",
  mexico:
    "Ej: Banco BBVA / SPEI · CLABE: 012345678901234567 · Titular: Nombre completo",
  peru: "Ej: BCP / Interbank / Yape / Plin · Cuenta o CCI: 002-... · Titular: Nombre completo",
  chile:
    "Ej: BancoEstado / CuentaRUT · N° Cuenta: ... · RUT: ... · Titular: Nombre completo",
};

function mergePaymentMethods(
  raw: unknown,
  fallbackQr = "",
  fallbackBank = ""
): PaymentMethodConfig[] {
  const arr = Array.isArray(raw) ? raw : [];
  const byId = new Map<string, any>();
  for (const item of arr) {
    if (item && typeof item === "object" && typeof item.id === "string") {
      byId.set(item.id.toLowerCase(), item);
    }
  }
  return DEFAULT_PAYMENT_METHODS.map((def) => {
    const saved = byId.get(def.id);
    if (saved) {
      return {
        ...def,
        accountInfo: String(saved.accountInfo || ""),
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

function toEightFeatureLines(features?: string[]): string[] {
  const list = Array.isArray(features) ? features : [];
  return Array.from({ length: 8 }, (_, idx) => String(list[idx] || ""));
}

interface PlanesTabProps {
  saasSettings: SaasSettings & { paymentMethods?: PaymentMethodConfig[] };
  plans: SaasPlan[];
  loadingSaas: boolean;
  authHeaders: () => Record<string, string>;
  onShowToast: (type: "ok" | "error", text: string) => void;
  onRefreshSaas: () => void;
}

export default function PlanesTab({
  saasSettings,
  plans,
  loadingSaas,
  authHeaders,
  onShowToast,
  onRefreshSaas,
}: PlanesTabProps) {
  // Lista local sincronizada para reflejar cambios al instante
  const [localPlans, setLocalPlans] = useState<SaasPlan[]>(plans);
  const [syncingDirect, setSyncingDirect] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  // Vista previa como cliente en el catálogo
  const [clientPreviewMode, setClientPreviewMode] = useState(false);
  const [previewCycle, setPreviewCycle] = useState<"monthly" | "annual">(
    "monthly"
  );

  // ── Estado: Prueba gratuita con candado ──
  const [trialLocked, setTrialLocked] = useState(true);
  const [trialEnabled, setTrialEnabled] = useState(saasSettings.trialEnabled);
  const [defaultTrialDays, setDefaultTrialDays] = useState(
    saasSettings.defaultTrialDays
  );
  const [supportWhatsapp, setSupportWhatsapp] = useState(
    saasSettings.supportWhatsapp
  );
  const [savingTrial, setSavingTrial] = useState(false);

  // ── Estado: Métodos de Pago (Bolivia, Binance, México, Perú, Chile) ──
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodConfig[]>(
    () =>
      mergePaymentMethods(
        saasSettings.paymentMethods,
        saasSettings.paymentQrUrl,
        saasSettings.paymentBankInfo
      )
  );
  const [paymentsModalOpen, setPaymentsModalOpen] = useState(false);
  const [activePayMethodId, setActivePayMethodId] = useState("bolivia");
  const [savingPayments, setSavingPayments] = useState(false);
  const [paymentsError, setPaymentsError] = useState<string | null>(null);

  // ── Estado: Modal Crear / Editar Plan (8 beneficios + vista previa en vivo) ──
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<number | null>(null);
  const [modalPreviewCycle, setModalPreviewCycle] = useState<
    "monthly" | "annual"
  >("monthly");
  const [planForm, setPlanForm] = useState({
    name: "",
    code: "",
    description: "",
    priceMonthly: "80",
    priceAnnual: "800",
    maxBranches: "1",
    featureLines: toEightFeatureLines([
      "Ventas POS rápidas",
      "Control de inventario",
      "Cierre de caja por turno",
    ]),
    isHighlighted: false,
    isActive: true,
    sortOrder: "1",
  });
  const [savingPlan, setSavingPlan] = useState(false);
  const [planModalError, setPlanModalError] = useState<string | null>(null);
  const [planToDelete, setPlanToDelete] = useState<SaasPlan | null>(null);

  useEffect(() => {
    if (Array.isArray(plans) && plans.length > 0) {
      setLocalPlans(plans);
    }
  }, [plans]);

  useEffect(() => {
    setTrialEnabled(saasSettings.trialEnabled);
    setDefaultTrialDays(saasSettings.defaultTrialDays);
    setSupportWhatsapp(saasSettings.supportWhatsapp);
    setPaymentMethods(
      mergePaymentMethods(
        saasSettings.paymentMethods,
        saasSettings.paymentQrUrl,
        saasSettings.paymentBankInfo
      )
    );
  }, [saasSettings]);

  const fetchDirectSaas = useCallback(async () => {
    setSyncingDirect(true);
    setCatalogError(null);
    try {
      const res = await fetch(`/api/admin/saas?t=${Date.now()}`, {
        headers: {
          "Cache-Control": "no-cache",
          ...authHeaders(),
        },
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(d.detail || d.error || `Error HTTP ${res.status}`);
      }
      if (Array.isArray(d.plans)) {
        setLocalPlans(d.plans);
      }
      if (d.settings) {
        setTrialEnabled(Boolean(d.settings.trialEnabled));
        setDefaultTrialDays(Number(d.settings.defaultTrialDays ?? 14));
        setSupportWhatsapp(String(d.settings.supportWhatsapp || "59100000000"));
        setPaymentMethods(
          mergePaymentMethods(
            d.settings.paymentMethods,
            d.settings.paymentQrUrl,
            d.settings.paymentBankInfo
          )
        );
      }
    } catch (err) {
      setCatalogError(
        err instanceof Error
          ? err.message
          : "No se pudo sincronizar el catálogo de planes."
      );
    } finally {
      setSyncingDirect(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    void fetchDirectSaas();
  }, [fetchDirectSaas]);

  const handleCancelTrialEdit = () => {
    setTrialEnabled(saasSettings.trialEnabled);
    setDefaultTrialDays(saasSettings.defaultTrialDays);
    setSupportWhatsapp(saasSettings.supportWhatsapp);
    setTrialLocked(true);
  };

  const handleSaveTrialSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTrial(true);
    try {
      const res = await fetch("/api/admin/saas", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          action: "save_settings",
          trialEnabled,
          defaultTrialDays: Math.max(0, Number(defaultTrialDays || 0)),
          supportWhatsapp,
          paymentMethods,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "No se pudo guardar.");
      setTrialLocked(true);
      onShowToast(
        "ok",
        trialEnabled && defaultTrialDays > 0
          ? `Guardado y bloqueado: ${defaultTrialDays} días gratis para nuevos usuarios.`
          : "Guardado y bloqueado: Prueba gratis desactivada."
      );
      onRefreshSaas();
      void fetchDirectSaas();
    } catch (err) {
      onShowToast(
        "error",
        err instanceof Error ? err.message : "Error al guardar configuración."
      );
    } finally {
      setSavingTrial(false);
    }
  };

  const updatePaymentMethodField = (
    methodId: string,
    patch: Partial<PaymentMethodConfig>
  ) => {
    setPaymentMethods((prev) =>
      prev.map((m) => (m.id === methodId ? { ...m, ...patch } : m))
    );
  };

  const handleUploadMethodQr = async (
    methodId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPaymentsError(null);
    try {
      const webpDataUrl = await compressImageToWebP(file, 640);
      updatePaymentMethodField(methodId, {
        qrUrl: webpDataUrl,
        isActive: true,
      });
      onShowToast("ok", "QR listo en WebP. Presiona Guardar Métodos de Pago.");
    } catch (err) {
      setPaymentsError(
        err instanceof Error ? err.message : "No se pudo procesar la imagen QR."
      );
    } finally {
      e.target.value = "";
    }
  };

  const handleSavePaymentMethods = async () => {
    setSavingPayments(true);
    setPaymentsError(null);
    try {
      const res = await fetch("/api/admin/saas", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          action: "save_settings",
          trialEnabled,
          defaultTrialDays,
          supportWhatsapp,
          paymentMethods,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok)
        throw new Error(d.error || "No se pudieron guardar los pagos.");
      onShowToast("ok", "Métodos de pago guardados correctamente.");
      setPaymentsModalOpen(false);
      onRefreshSaas();
      void fetchDirectSaas();
    } catch (err) {
      setPaymentsError(
        err instanceof Error ? err.message : "Error al guardar métodos de pago."
      );
    } finally {
      setSavingPayments(false);
    }
  };

  const openCreatePlanModal = () => {
    setEditingPlanId(null);
    setPlanModalError(null);
    setModalPreviewCycle("monthly");
    setPlanForm({
      name: "",
      code: "",
      description: "",
      priceMonthly: "80",
      priceAnnual: "800",
      maxBranches: "1",
      featureLines: toEightFeatureLines([
        "Ventas POS rápidas",
        "Control de inventario",
        "Cierre de caja por turno",
        "1 sucursal",
      ]),
      isHighlighted: false,
      isActive: true,
      sortOrder: String(localPlans.length + 1),
    });
    setPlanModalOpen(true);
  };

  const openEditPlanModal = (p: SaasPlan) => {
    setEditingPlanId(p.id);
    setPlanModalError(null);
    setModalPreviewCycle("monthly");
    setPlanForm({
      name: p.name,
      code: p.code,
      description: p.description,
      priceMonthly: String(p.priceMonthly),
      priceAnnual: String(p.priceAnnual),
      maxBranches: String(p.maxBranches),
      featureLines: toEightFeatureLines(p.features),
      isHighlighted: p.isHighlighted,
      isActive: p.isActive,
      sortOrder: String(p.sortOrder),
    });
    setPlanModalOpen(true);
  };

  const handleFeatureLineChange = (index: number, value: string) => {
    setPlanForm((prev) => {
      const next = [...prev.featureLines];
      next[index] = value;
      return { ...prev, featureLines: next };
    });
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlanModalError(null);

    if (!planForm.name.trim() || planForm.name.trim().length < 2) {
      setPlanModalError("Escribe un nombre válido para el plan.");
      return;
    }

    setSavingPlan(true);
    try {
      const features = planForm.featureLines
        .map((line) => line.trim())
        .filter(Boolean);

      const res = await fetch("/api/admin/saas", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          action: "save_plan",
          id: editingPlanId,
          name: planForm.name.trim(),
          code: planForm.code.trim(),
          description: planForm.description.trim(),
          priceMonthly: Number(planForm.priceMonthly || 0),
          priceAnnual: Number(planForm.priceAnnual || 0),
          maxBranches: Math.max(1, Number(planForm.maxBranches || 1)),
          features,
          isHighlighted: planForm.isHighlighted,
          isActive: planForm.isActive,
          sortOrder: Number(planForm.sortOrder || 0),
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(d.error || `Error HTTP ${res.status} al guardar.`);
      }

      if (Array.isArray(d.plans)) {
        setLocalPlans(d.plans);
      } else {
        await fetchDirectSaas();
      }
      setCatalogError(null);
      onShowToast("ok", d.message || "Plan guardado correctamente.");
      setPlanModalOpen(false);
      onRefreshSaas();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "No se pudo guardar el plan.";
      setPlanModalError(msg);
      onShowToast("error", msg);
    } finally {
      setSavingPlan(false);
    }
  };

  const handleTogglePlanActive = async (p: SaasPlan) => {
    try {
      const res = await fetch("/api/admin/saas", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          action: "toggle_plan",
          id: p.id,
          isActive: !p.isActive,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Error al cambiar estado.");
      if (Array.isArray(d.plans)) setLocalPlans(d.plans);
      onShowToast(
        "ok",
        !p.isActive
          ? `Plan "${p.name}" activado.`
          : `Plan "${p.name}" ocultado.`
      );
      onRefreshSaas();
    } catch {
      onShowToast("error", "No se pudo actualizar el estado del plan.");
    }
  };

  const handleDeletePlan = async () => {
    if (!planToDelete) return;
    try {
      const res = await fetch("/api/admin/saas", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ action: "delete_plan", id: planToDelete.id }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Error al eliminar plan.");
      if (Array.isArray(d.plans)) setLocalPlans(d.plans);
      onShowToast("ok", `Plan "${planToDelete.name}" eliminado.`);
      setPlanToDelete(null);
      onRefreshSaas();
    } catch {
      onShowToast("error", "No se pudo eliminar el plan.");
    }
  };

  const activePaymentMethod =
    paymentMethods.find((m) => m.id === activePayMethodId) || paymentMethods[0];
  const configuredMethodsCount = paymentMethods.filter(
    (m) => m.isActive && (m.qrUrl || m.accountInfo.trim())
  ).length;

  const previewFeatures = planForm.featureLines
    .map((f) => f.trim())
    .filter(Boolean);
  const modalPreviewPrice =
    modalPreviewCycle === "annual"
      ? Number(planForm.priceAnnual || 0)
      : Number(planForm.priceMonthly || 0);
  const modalPreviewBranches = Math.max(1, Number(planForm.maxBranches || 1));

  const visiblePlansForPreview = localPlans.filter((p) => p.isActive);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Planes y Prueba Gratis
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Controla los días gratis con candado, gestiona tus cuentas/QR por
            país y administra tu catálogo de planes.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => void fetchDirectSaas()}
            className="kalu-adm-silver-btn px-3 py-2.5 rounded-xl text-xs font-bold text-white flex items-center gap-1.5"
          >
            <RefreshCw
              size={14}
              className={syncingDirect || loadingSaas ? "animate-spin" : ""}
            />
            Actualizar
          </button>
          <button
            type="button"
            onClick={openCreatePlanModal}
            style={{
              background: "linear-gradient(180deg, #16a34a 0%, #15803d 100%)",
              borderColor: "#4ade80",
            }}
            className="px-4 py-2.5 rounded-xl border text-xs font-bold text-white flex items-center gap-2 transition hover:brightness-110"
          >
            <Plus size={15} /> Nuevo Plan
          </button>
        </div>
      </div>

      {/* FILA SUPERIOR: PRUEBA GRATUITA CON CANDADO + MÉTODOS DE PAGO */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 1. PRUEBA GRATUITA CON CANDADO */}
        <form
          onSubmit={handleSaveTrialSettings}
          className={`lg:col-span-6 kalu-adm-card rounded-3xl p-5 space-y-4 transition ${
            trialLocked ? "border-white/20" : "border-emerald-400/60"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                  Prueba Gratis para Nuevos Usuarios
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase border ${
                    trialLocked
                      ? "bg-white/10 border-white/25 text-slate-200"
                      : "bg-emerald-500/20 border-emerald-400/60 text-emerald-200"
                  }`}
                >
                  {trialLocked ? (
                    <>
                      <Lock size={10} /> Guardado
                    </>
                  ) : (
                    <>
                      <Unlock size={10} /> Editando
                    </>
                  )}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {trialLocked
                  ? "Protegido con candado para evitar cambios accidentales."
                  : "Modifica los días exactos (ej. 14, 30 o 130) y guarda para volver a sellar."}
              </p>
            </div>

            {trialLocked && (
              <button
                type="button"
                onClick={() => setTrialLocked(false)}
                className="kalu-adm-silver-btn px-3.5 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5 shrink-0"
              >
                <Edit3 size={13} /> Editar
              </button>
            )}
          </div>

          {trialLocked ? (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-2xl border border-white/15 bg-black/45 p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Duración configurada
                </p>
                <p className="text-2xl font-black font-mono text-white mt-1">
                  {trialEnabled && defaultTrialDays > 0
                    ? `${defaultTrialDays} días`
                    : "Sin prueba"}
                </p>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 mt-1">
                  <Lock size={10} /> Sellado en servidor
                </span>
              </div>

              <div className="rounded-2xl border border-white/15 bg-black/45 p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  WhatsApp Soporte
                </p>
                <p className="text-base sm:text-lg font-bold font-mono text-white mt-1.5 truncate">
                  {supportWhatsapp || "No configurado"}
                </p>
                <p className="text-[10px] text-slate-400 mt-1">
                  Contacto oficial de clientes
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-2xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5">
                <span className="text-xs font-bold text-white">
                  Estado de la prueba gratuita
                </span>
                <button
                  type="button"
                  onClick={() => setTrialEnabled((v) => !v)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold border transition ${
                    trialEnabled
                      ? "bg-emerald-600/30 border-emerald-400/70 text-white"
                      : "bg-white/10 border-white/25 text-slate-300"
                  }`}
                >
                  {trialEnabled ? "Activada" : "Desactivada"}
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {[0, 7, 14, 30].map((days) => {
                  const selected = defaultTrialDays === days;
                  return (
                    <button
                      key={days}
                      type="button"
                      onClick={() => {
                        setTrialEnabled(days > 0);
                        setDefaultTrialDays(days);
                      }}
                      className={`py-2 rounded-xl text-xs font-bold transition ${
                        selected
                          ? "bg-emerald-600 border border-emerald-400 text-white"
                          : "kalu-adm-silver-btn text-slate-200"
                      }`}
                    >
                      {days === 0 ? "0 días" : `${days} días`}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300 block mb-1">
                    Días exactos (ej: 14 o 130)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={3650}
                    value={defaultTrialDays}
                    onChange={(e) => {
                      const val = Math.max(0, Number(e.target.value || 0));
                      setDefaultTrialDays(val);
                      if (val > 0) setTrialEnabled(true);
                    }}
                    className="kalu-adm-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold text-white outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300 block mb-1">
                    WhatsApp Soporte
                  </label>
                  <input
                    type="text"
                    value={supportWhatsapp}
                    onChange={(e) => setSupportWhatsapp(e.target.value)}
                    placeholder="59170000000"
                    className="kalu-adm-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono text-white outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleCancelTrialEdit}
                  className="flex-1 kalu-adm-silver-btn py-2.5 rounded-xl text-xs font-bold text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingTrial}
                  style={{
                    background:
                      "linear-gradient(180deg, #16a34a 0%, #15803d 100%)",
                    borderColor: "#4ade80",
                  }}
                  className="flex-1 py-2.5 rounded-xl border text-xs font-bold text-white flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {savingTrial ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Lock size={13} />
                  )}
                  Guardar y bloquear
                </button>
              </div>
            </div>
          )}
        </form>

        {/* 2. MÉTODOS DE PAGO POR PAÍS + BINANCE */}
        <div className="lg:col-span-6 kalu-adm-card rounded-3xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <CreditCard size={15} className="text-emerald-400" />
                Pagos Oficiales (QR y Cuentas)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Configura QR y/o número de cuenta para Bolivia, Binance, México,
                Perú y Chile.
              </p>
            </div>
            <span className="rounded-full border border-emerald-400/45 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-200 shrink-0">
              {configuredMethodsCount} / {paymentMethods.length} activos
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {paymentMethods.map((m) => {
              const ready =
                m.isActive &&
                (Boolean(m.qrUrl) || Boolean(m.accountInfo.trim()));
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setActivePayMethodId(m.id);
                    setPaymentsError(null);
                    setPaymentsModalOpen(true);
                  }}
                  className={`rounded-2xl border p-2.5 text-left transition ${
                    ready
                      ? "border-emerald-400/55 bg-emerald-500/15 text-white"
                      : "border-white/15 bg-black/45 text-slate-300 hover:border-white/35"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-black uppercase text-emerald-300">
                      {m.countryCode}
                    </span>
                    <span
                      className={`h-2 w-2 rounded-full ${
                        ready ? "bg-emerald-400" : "bg-slate-600"
                      }`}
                    />
                  </div>
                  <p className="text-xs font-bold text-white mt-1 truncate">
                    {m.label}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">
                    {m.qrUrl && m.accountInfo.trim()
                      ? "QR + Cuenta"
                      : m.qrUrl
                      ? "Con QR"
                      : m.accountInfo.trim()
                      ? "Con Cuenta"
                      : "Sin configurar"}
                  </p>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setPaymentsError(null);
              setPaymentsModalOpen(true);
            }}
            style={{
              background: "linear-gradient(180deg, #16a34a 0%, #15803d 100%)",
              borderColor: "#4ade80",
            }}
            className="w-full py-3 rounded-xl border text-xs font-bold uppercase tracking-wider text-white flex items-center justify-center gap-2 transition hover:brightness-110"
          >
            <Globe size={15} />
            Configurar Pagos (Bolivia · Binance · México · Perú · Chile)
          </button>
        </div>
      </div>

      {/* AVISO SI HUBO ERROR DE CONEXIÓN */}
      {catalogError && (
        <div className="rounded-2xl border border-red-400/55 bg-red-500/15 px-4 py-3 text-xs font-semibold text-red-200 flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <AlertTriangle size={16} className="shrink-0" />
            <span>Error al cargar planes: {catalogError}</span>
          </span>
          <button
            type="button"
            onClick={() => void fetchDirectSaas()}
            className="rounded-lg border border-red-300/50 bg-red-500/25 px-3 py-1 text-[11px] font-bold text-white shrink-0"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* CATÁLOGO DE PLANES + INTERRUPTOR VISTA PREVIA CLIENTE */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
              Catálogo de Planes ({localPlans.length})
            </h2>
            {(syncingDirect || loadingSaas) && (
              <Loader2 size={15} className="animate-spin text-emerald-400" />
            )}
          </div>

          {localPlans.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {clientPreviewMode && (
                <div className="inline-flex rounded-xl border border-white/20 bg-black/50 p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewCycle("monthly")}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition ${
                      previewCycle === "monthly"
                        ? "bg-emerald-600 text-white"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    Mensual
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewCycle("annual")}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition ${
                      previewCycle === "annual"
                        ? "bg-emerald-600 text-white"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    Anual
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setClientPreviewMode((v) => !v)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition ${
                  clientPreviewMode
                    ? "border-emerald-400/70 bg-emerald-600/25 text-white"
                    : "kalu-adm-silver-btn text-white"
                }`}
              >
                <Eye size={14} />
                <span>
                  {clientPreviewMode
                    ? "Volver a Modo Edición"
                    : "Vista previa cliente"}
                </span>
              </button>
            </div>
          )}
        </div>

        {localPlans.length === 0 ? (
          <div className="kalu-adm-card rounded-3xl p-10 text-center space-y-3">
            <Layers size={36} className="mx-auto text-slate-400 opacity-60" />
            <p className="text-sm font-bold text-white">
              Todavía no hay planes creados
            </p>
            <button
              type="button"
              onClick={openCreatePlanModal}
              style={{
                background: "linear-gradient(180deg, #16a34a 0%, #15803d 100%)",
                borderColor: "#4ade80",
              }}
              className="px-4 py-2.5 rounded-xl border text-xs font-bold text-white inline-flex items-center gap-1.5"
            >
              <Plus size={14} /> Crear primer plan
            </button>
          </div>
        ) : clientPreviewMode ? (
          /* ── VISTA PREVIA EXACTA DE CÓMO LO VE EL CLIENTE ── */
          <div className="rounded-3xl border border-emerald-400/35 bg-black/70 p-6 sm:p-8 space-y-6">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                <Eye size={12} /> Vista previa del cliente
              </span>
              <h3 className="text-2xl font-black text-white tracking-tight">
                Planes y Suscripción
              </h3>
              <p className="text-xs sm:text-sm text-slate-300">
                Así verán tus clientes los {visiblePlansForPreview.length}{" "}
                plan(es) activos en su módulo de Planes.
              </p>
            </div>

            {visiblePlansForPreview.length === 0 ? (
              <p className="text-center text-xs text-slate-400 py-8">
                Todos tus planes están ocultos. Activa al menos uno para que los
                clientes puedan verlo.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 max-w-5xl mx-auto">
                {visiblePlansForPreview.map((plan) => {
                  const price =
                    previewCycle === "annual"
                      ? plan.priceAnnual
                      : plan.priceMonthly;
                  return (
                    <div
                      key={plan.id}
                      style={
                        plan.isHighlighted
                          ? {
                              background:
                                "linear-gradient(155deg, rgba(22, 163, 74, 0.24) 0%, rgba(255, 255, 255, 0.05) 100%)",
                              borderColor: "rgba(74, 222, 128, 0.7)",
                            }
                          : {
                              background:
                                "linear-gradient(155deg, rgba(255, 255, 255, 0.07) 0%, rgba(148, 163, 184, 0.03) 100%)",
                              borderColor: "rgba(226, 232, 240, 0.18)",
                            }
                      }
                      className="rounded-3xl border p-6 flex flex-col justify-between gap-5"
                    >
                      <div className="space-y-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-lg font-black text-white">
                            {plan.name}
                          </h4>
                          {plan.isHighlighted && (
                            <span className="rounded-full bg-emerald-500/25 border border-emerald-300/60 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-100 shrink-0">
                              Recomendado
                            </span>
                          )}
                        </div>

                        {plan.description && (
                          <p className="text-xs text-slate-300 leading-relaxed">
                            {plan.description}
                          </p>
                        )}

                        <div className="pt-1">
                          <p className="text-3xl font-black font-mono text-white">
                            {fmtMoney(price)}
                            <span className="text-xs font-sans font-normal text-slate-400">
                              {" "}
                              / {previewCycle === "annual" ? "año" : "mes"}
                            </span>
                          </p>
                        </div>

                        <div className="inline-flex items-center gap-1.5 rounded-xl bg-white/[0.08] border border-white/15 px-3 py-1.5 text-xs font-bold text-white">
                          <Building2 size={13} className="text-emerald-300" />
                          <span>
                            {plan.maxBranches === 1
                              ? "1 tienda / sucursal"
                              : `Hasta ${plan.maxBranches} tiendas`}
                          </span>
                        </div>

                        {plan.features.length > 0 && (
                          <ul className="space-y-2 pt-3 border-t border-white/12">
                            {plan.features.map((f, i) => (
                              <li
                                key={i}
                                className="flex items-start gap-2 text-xs text-slate-200"
                              >
                                <Check
                                  size={14}
                                  className="text-emerald-400 shrink-0 mt-0.5"
                                />
                                <span>{f}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div
                        style={{
                          background: plan.isHighlighted
                            ? "linear-gradient(180deg, #16a34a 0%, #15803d 100%)"
                            : "rgba(255,255,255,0.1)",
                          borderColor: plan.isHighlighted
                            ? "#4ade80"
                            : "rgba(255,255,255,0.22)",
                        }}
                        className="w-full py-3 rounded-xl border text-center text-xs font-bold uppercase tracking-wider text-white"
                      >
                        Adquirir este plan
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* ── MODO EDICIÓN DEL ADMINISTRADOR ── */
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {localPlans.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-3xl p-5 flex flex-col justify-between gap-4 transition ${
                  plan.isHighlighted
                    ? "kalu-adm-card-highlight"
                    : "kalu-adm-card"
                } ${!plan.isActive ? "opacity-60" : ""}`}
              >
                <div className="space-y-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-lg font-bold text-white">
                        {plan.name}
                      </h3>
                      {plan.isHighlighted && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/30 border border-emerald-300/60 text-white">
                          Destacado
                        </span>
                      )}
                      {!plan.isActive && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-red-500/25 border border-red-400/50 text-red-200">
                          Oculto
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 mt-1">
                      {plan.description}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-2xl bg-black/45 border border-white/15 p-3">
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        Mensual
                      </p>
                      <p className="text-lg font-bold font-mono text-white mt-0.5">
                        {fmtMoney(plan.priceMonthly)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-black/45 border border-emerald-400/30 p-3">
                      <p className="text-[10px] font-bold uppercase text-emerald-300">
                        Anual
                      </p>
                      <p className="text-lg font-bold font-mono text-white mt-0.5">
                        {fmtMoney(plan.priceAnnual)}
                      </p>
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 px-3 py-1.5 text-xs font-bold text-white">
                    <Building2 size={13} className="text-emerald-300" />
                    <span>
                      {plan.maxBranches === 1
                        ? "Hasta 1 tienda"
                        : `Hasta ${plan.maxBranches} tiendas`}
                    </span>
                  </div>

                  {plan.features.length > 0 && (
                    <ul className="space-y-1.5 pt-1">
                      {plan.features.map((f, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 text-xs text-slate-200"
                        >
                          <Check
                            size={13}
                            className="text-emerald-400 shrink-0 mt-0.5"
                          />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-white/15">
                  <button
                    type="button"
                    onClick={() => openEditPlanModal(plan)}
                    className="flex-1 kalu-adm-silver-btn py-2 rounded-xl text-xs font-bold text-white inline-flex items-center justify-center gap-1.5"
                  >
                    <Edit3 size={13} /> Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleTogglePlanActive(plan)}
                    className="kalu-adm-silver-btn px-3 py-2 rounded-xl text-xs font-bold text-white"
                  >
                    {plan.isActive ? "Ocultar" : "Mostrar"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlanToDelete(plan)}
                    className="kalu-adm-red-btn p-2 rounded-xl text-white"
                    title="Eliminar plan"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ═══════════════ MODAL: CONFIGURAR MÉTODOS DE PAGO (5 OPCIONES) ═══════════════ */}
      {paymentsModalOpen && activePaymentMethod && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setPaymentsModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="kalu-adm-modal w-full max-w-2xl rounded-3xl p-5 sm:p-6 space-y-5 max-h-[92vh] overflow-y-auto custom-scrollbar"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <CreditCard size={18} className="text-emerald-400" />
                  Métodos de Pago por País y Binance
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Activa cada método y sube su QR y/o número de cuenta directa.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaymentsModalOpen(false)}
                className="kalu-adm-silver-btn p-1.5 rounded-lg text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {paymentMethods.map((m) => {
                const selected = m.id === activePaymentMethod.id;
                const configured =
                  m.isActive &&
                  (Boolean(m.qrUrl) || Boolean(m.accountInfo.trim()));
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setActivePayMethodId(m.id)}
                    className={`rounded-xl border px-2.5 py-2.5 text-center transition ${
                      selected
                        ? "border-emerald-400 bg-emerald-600/30 text-white"
                        : "border-white/15 bg-white/[0.04] text-slate-300 hover:border-white/35"
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          configured ? "bg-emerald-400" : "bg-slate-600"
                        }`}
                      />
                      <span className="text-xs font-bold">{m.label}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {m.countryCode}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl border border-white/15 bg-black/45 p-4 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-white">
                    {activePaymentMethod.label} ({activePaymentMethod.currency})
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Puedes cargar solo número de cuenta, solo QR, o ambos.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    updatePaymentMethodField(activePaymentMethod.id, {
                      isActive: !activePaymentMethod.isActive,
                    })
                  }
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition ${
                    activePaymentMethod.isActive
                      ? "bg-emerald-600/30 border-emerald-400/70 text-white"
                      : "bg-white/10 border-white/25 text-slate-300"
                  }`}
                >
                  {activePaymentMethod.isActive
                    ? "Visible al cliente"
                    : "Oculto"}
                </button>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="w-32 h-32 rounded-2xl bg-black border border-white/20 flex items-center justify-center overflow-hidden shrink-0">
                  {activePaymentMethod.qrUrl ? (
                    <img
                      src={activePaymentMethod.qrUrl}
                      alt={`QR ${activePaymentMethod.label}`}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="text-center p-2">
                      <QrCode size={32} className="mx-auto text-slate-500" />
                      <span className="text-[10px] text-slate-500 block mt-1">
                        Sin QR
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex-1 w-full space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <label className="kalu-adm-silver-btn cursor-pointer inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white">
                      <Upload size={13} />
                      <span>
                        {activePaymentMethod.qrUrl
                          ? "Cambiar QR"
                          : `Subir QR (${activePaymentMethod.label})`}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          void handleUploadMethodQr(activePaymentMethod.id, e)
                        }
                        className="hidden"
                      />
                    </label>
                    {activePaymentMethod.qrUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          updatePaymentMethodField(activePaymentMethod.id, {
                            qrUrl: "",
                          })
                        }
                        className="kalu-adm-red-btn rounded-xl px-3 py-2 text-xs font-bold text-white"
                      >
                        Quitar QR
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">
                      Número de cuenta / Datos bancarios / Pay ID
                    </label>
                    <textarea
                      rows={3}
                      value={activePaymentMethod.accountInfo}
                      onChange={(e) =>
                        updatePaymentMethodField(activePaymentMethod.id, {
                          accountInfo: e.target.value,
                        })
                      }
                      placeholder={
                        PAYMENT_PLACEHOLDERS[activePaymentMethod.id] ||
                        "Escribe el banco, número de cuenta y titular"
                      }
                      className="kalu-adm-input w-full rounded-xl px-3.5 py-2.5 text-xs text-white outline-none resize-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {paymentsError && (
              <div className="rounded-xl border border-red-400/50 bg-red-500/15 px-3.5 py-2.5 text-xs font-semibold text-red-200 flex items-center gap-2">
                <AlertTriangle size={15} className="shrink-0" />
                <span>{paymentsError}</span>
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setPaymentsModalOpen(false)}
                className="flex-1 kalu-adm-silver-btn py-3 rounded-xl text-xs font-bold text-white"
              >
                Cerrar
              </button>
              <button
                type="button"
                disabled={savingPayments}
                onClick={() => void handleSavePaymentMethods()}
                style={{
                  background:
                    "linear-gradient(180deg, #16a34a 0%, #15803d 100%)",
                  borderColor: "#4ade80",
                }}
                className="flex-1 py-3 rounded-xl border text-xs font-bold text-white flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {savingPayments ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Save size={14} />
                )}
                Guardar Métodos de Pago
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════ MODAL CREAR / EDITAR PLAN + VISTA PREVIA EN VIVO ═══════════════ */}
      {planModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
          onClick={() => setPlanModalOpen(false)}
        >
          <form
            onSubmit={handleSavePlan}
            onClick={(e) => e.stopPropagation()}
            className="kalu-adm-modal w-full max-w-5xl rounded-3xl p-5 sm:p-6 space-y-5 max-h-[92vh] overflow-y-auto custom-scrollbar"
          >
            <div className="flex items-center justify-between border-b border-white/12 pb-3">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {editingPlanId ? "Editar Plan" : "Crear Nuevo Plan"}
                </h3>
                <p className="text-xs text-slate-400">
                  Completa los datos a la izquierda y mira la vista previa en
                  vivo a la derecha.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPlanModalOpen(false)}
                className="kalu-adm-silver-btn p-1.5 rounded-lg text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* COLUMNA IZQUIERDA: FORMULARIO */}
              <div className="lg:col-span-7 space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">
                      Nombre del plan
                    </label>
                    <input
                      type="text"
                      required
                      value={planForm.name}
                      onChange={(e) =>
                        setPlanForm((p) => ({ ...p, name: e.target.value }))
                      }
                      placeholder="Ej: Plan Individual"
                      className="kalu-adm-input w-full rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">
                      Descripción corta
                    </label>
                    <input
                      type="text"
                      value={planForm.description}
                      onChange={(e) =>
                        setPlanForm((p) => ({
                          ...p,
                          description: e.target.value,
                        }))
                      }
                      placeholder="Ej: Para negocios pequeños"
                      className="kalu-adm-input w-full rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">
                      Precio Mes (Bs.)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      required
                      value={planForm.priceMonthly}
                      onChange={(e) =>
                        setPlanForm((p) => ({
                          ...p,
                          priceMonthly: e.target.value,
                        }))
                      }
                      className="kalu-adm-input w-full rounded-xl px-3 py-2.5 text-sm font-mono text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase text-emerald-300 block mb-1">
                      Precio Año (Bs.)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      required
                      value={planForm.priceAnnual}
                      onChange={(e) =>
                        setPlanForm((p) => ({
                          ...p,
                          priceAnnual: e.target.value,
                        }))
                      }
                      className="kalu-adm-input w-full rounded-xl px-3 py-2.5 text-sm font-mono text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">
                      Máx. Tiendas
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      required
                      value={planForm.maxBranches}
                      onChange={(e) =>
                        setPlanForm((p) => ({
                          ...p,
                          maxBranches: e.target.value,
                        }))
                      }
                      className="kalu-adm-input w-full rounded-xl px-3 py-2.5 text-sm font-mono text-white outline-none"
                    />
                  </div>
                </div>

                {/* 8 LÍNEAS NUMERADAS OPCIONALES */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold uppercase text-slate-200">
                      Beneficios incluidos (Líneas 1 al 8 · Opcionales)
                    </label>
                    <span className="text-[10px] text-slate-400">
                      Deja vacías las que no uses
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {planForm.featureLines.map((lineVal, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/50 px-2.5 py-1.5 focus-within:border-emerald-400/70"
                      >
                        <span className="h-6 w-6 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-black font-mono flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <input
                          type="text"
                          value={lineVal}
                          onChange={(e) =>
                            handleFeatureLineChange(idx, e.target.value)
                          }
                          placeholder={`Beneficio ${idx + 1} (opcional)`}
                          className="w-full bg-transparent text-xs text-white placeholder:text-slate-500 outline-none py-1"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={planForm.isHighlighted}
                      onChange={(e) =>
                        setPlanForm((p) => ({
                          ...p,
                          isHighlighted: e.target.checked,
                        }))
                      }
                      className="accent-emerald-500 h-4 w-4"
                    />
                    Destacar como recomendado
                  </label>

                  <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={planForm.isActive}
                      onChange={(e) =>
                        setPlanForm((p) => ({
                          ...p,
                          isActive: e.target.checked,
                        }))
                      }
                      className="accent-emerald-500 h-4 w-4"
                    />
                    Plan visible para clientes
                  </label>
                </div>
              </div>

              {/* COLUMNA DERECHA: VISTA PREVIA EN VIVO */}
              <div className="lg:col-span-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    <Eye size={13} /> Vista previa en vivo
                  </span>
                  <div className="inline-flex rounded-lg border border-white/15 bg-black/60 p-0.5">
                    <button
                      type="button"
                      onClick={() => setModalPreviewCycle("monthly")}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition ${
                        modalPreviewCycle === "monthly"
                          ? "bg-emerald-600 text-white"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      Mes
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalPreviewCycle("annual")}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition ${
                        modalPreviewCycle === "annual"
                          ? "bg-emerald-600 text-white"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      Año
                    </button>
                  </div>
                </div>

                <div
                  style={
                    planForm.isHighlighted
                      ? {
                          background:
                            "linear-gradient(155deg, rgba(22, 163, 74, 0.25) 0%, rgba(255, 255, 255, 0.05) 100%)",
                          borderColor: "rgba(74, 222, 128, 0.75)",
                        }
                      : {
                          background:
                            "linear-gradient(155deg, rgba(255, 255, 255, 0.08) 0%, rgba(148, 163, 184, 0.03) 100%)",
                          borderColor: "rgba(226, 232, 240, 0.2)",
                        }
                  }
                  className="rounded-3xl border p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-lg font-black text-white">
                      {planForm.name.trim() || "Nombre del Plan"}
                    </h4>
                    {planForm.isHighlighted && (
                      <span className="rounded-full bg-emerald-500/25 border border-emerald-300/60 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-100 shrink-0">
                        Recomendado
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed min-h-[32px]">
                    {planForm.description.trim() ||
                      "Descripción breve de lo que incluye este plan."}
                  </p>

                  <div>
                    <p className="text-3xl font-black font-mono text-white">
                      {fmtMoney(modalPreviewPrice)}
                      <span className="text-xs font-sans font-normal text-slate-400">
                        {" "}
                        / {modalPreviewCycle === "annual" ? "año" : "mes"}
                      </span>
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-1.5 rounded-xl bg-white/[0.08] border border-white/15 px-3 py-1.5 text-xs font-bold text-white">
                    <Building2 size={13} className="text-emerald-300" />
                    <span>
                      {modalPreviewBranches === 1
                        ? "1 tienda / sucursal"
                        : `Hasta ${modalPreviewBranches} tiendas`}
                    </span>
                  </div>

                  <ul className="space-y-2 pt-3 border-t border-white/12">
                    {previewFeatures.length === 0 ? (
                      <li className="text-xs text-slate-500 italic">
                        Agrega beneficios en las líneas 1 al 8…
                      </li>
                    ) : (
                      previewFeatures.map((feat, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-xs text-slate-200"
                        >
                          <Check
                            size={14}
                            className="text-emerald-400 shrink-0 mt-0.5"
                          />
                          <span>{feat}</span>
                        </li>
                      ))
                    )}
                  </ul>

                  <div
                    style={{
                      background: planForm.isHighlighted
                        ? "linear-gradient(180deg, #16a34a 0%, #15803d 100%)"
                        : "rgba(255,255,255,0.1)",
                      borderColor: planForm.isHighlighted
                        ? "#4ade80"
                        : "rgba(255,255,255,0.22)",
                    }}
                    className="w-full py-2.5 rounded-xl border text-center text-xs font-bold uppercase tracking-wider text-white"
                  >
                    Adquirir este plan
                  </div>
                </div>
              </div>
            </div>

            {planModalError && (
              <div className="rounded-xl border border-red-400/50 bg-red-500/15 px-3.5 py-2.5 text-xs font-semibold text-red-200 flex items-center gap-2">
                <AlertTriangle size={15} className="shrink-0" />
                <span>{planModalError}</span>
              </div>
            )}

            <div className="flex gap-3 pt-2 border-t border-white/12">
              <button
                type="button"
                onClick={() => setPlanModalOpen(false)}
                className="flex-1 kalu-adm-silver-btn py-3 rounded-xl text-xs font-bold text-white"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingPlan}
                style={{
                  background:
                    "linear-gradient(180deg, #16a34a 0%, #15803d 100%)",
                  borderColor: "#4ade80",
                  color: "#ffffff",
                }}
                className="flex-1 py-3 rounded-xl border text-xs font-extrabold uppercase tracking-wider text-white flex items-center justify-center gap-1.5 transition hover:brightness-110 disabled:opacity-50"
              >
                {savingPlan ? (
                  <Loader2 size={14} className="animate-spin text-white" />
                ) : (
                  <Save size={14} className="text-white" />
                )}
                <span>{savingPlan ? "Guardando…" : "Guardar Plan"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL CONFIRMAR ELIMINACIÓN DE PLAN */}
      {planToDelete && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="kalu-adm-modal w-full max-w-sm rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold text-white">
              ¿Eliminar &ldquo;{planToDelete.name}&rdquo;?
            </h3>
            <p className="text-xs text-slate-300">
              Este plan dejará de mostrarse para nuevas suscripciones. Los
              usuarios que ya lo tenían activo no pierden sus días.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setPlanToDelete(null)}
                className="flex-1 kalu-adm-silver-btn py-2.5 rounded-xl text-xs font-bold text-white"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleDeletePlan()}
                className="flex-1 kalu-adm-red-btn py-2.5 rounded-xl text-xs font-bold text-white"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}