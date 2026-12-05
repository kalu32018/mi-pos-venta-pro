"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  CreditCard,
  Eye,
  EyeOff,
  Inbox,
  Layers,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  RefreshCw,
  Settings,
  Shield,
  ShieldCheck,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import {
  clearUserLocalCache,
  getSessionToken,
  setSessionToken,
} from "@/lib/session";
import {
  AdminTab,
  LOGO_IMAGE_URL,
  OverviewData,
  PaymentRow,
  SaasPlan,
  SaasSettings,
  SubscriptionRequestRow,
  UserStatusFilter,
} from "./components/adminTypes";
import IngresosTab from "./components/IngresosTab";
import UsuariosTab from "./components/UsuariosTab";
import PlanesTab from "./components/PlanesTab";
import PosVentasTab from "./components/PosVentasTab";
import SolicitudesTab from "./components/SolicitudesTab";
import PagosTab from "./components/PagosTab";
import SoporteTab from "./components/SoporteTab";
import ConfigTab from "./components/ConfigTab";

const NAV_ITEMS: {
  id: AdminTab;
  label: string;
  icon: React.ElementType;
}[] = [
  { id: "ingresos", label: "Ingresos", icon: TrendingUp },
  { id: "usuarios", label: "Usuarios", icon: Users },
  { id: "planes", label: "Planes", icon: Layers },
  { id: "pos_ventas", label: "POS de Ventas", icon: Cpu },
  { id: "solicitudes", label: "Solicitudes", icon: Inbox },
  { id: "pagos", label: "Pagos", icon: CreditCard },
  { id: "soporte", label: "Chat y Soporte", icon: MessageSquare },
  { id: "config", label: "Configuración", icon: Settings },
];

export default function AdminDashboardPage() {
  const router = useRouter();

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [adminUser, setAdminUser] = useState<{
    id: number;
    email: string;
    name: string;
  } | null>(null);

  // Login directo Administrador
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Navegación
  const [activeTab, setActiveTab] = useState<AdminTab>("ingresos");
  const [userInitialFilter, setUserInitialFilter] =
    useState<UserStatusFilter>("all");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Datos compartidos
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [loadingSaas, setLoadingSaas] = useState(false);
  const [saasSettings, setSaasSettings] = useState<SaasSettings>({
    trialEnabled: true,
    defaultTrialDays: 14,
    paymentQrUrl: "",
    paymentBankInfo: "",
    supportWhatsapp: "59100000000",
  });
  const [plans, setPlans] = useState<SaasPlan[]>([]);
  const [requests, setRequests] = useState<SubscriptionRequestRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);

  // Visor global de comprobantes + Toast
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(
    null
  );
  const [toast, setToast] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  const showToast = useCallback((type: "ok" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => {
    document.documentElement.style.backgroundColor = "#000000";
    document.body.style.backgroundColor = "#000000";
  }, []);

  const authHeaders = useCallback((): Record<string, string> => {
    const token = getSessionToken();
    return token
      ? { authorization: `Bearer ${token}`, "Cache-Control": "no-cache" }
      : { "Cache-Control": "no-cache" };
  }, []);

  const checkAdminAccess = useCallback(async () => {
    setCheckingAuth(true);
    const token = getSessionToken();
    if (!token) {
      setIsAuthenticated(false);
      setIsSuperAdmin(false);
      setAdminUser(null);
      setCheckingAuth(false);
      return;
    }

    try {
      const res = await fetch(`/api/admin/activate?t=${Date.now()}`, {
        headers: {
          authorization: `Bearer ${token}`,
          "Cache-Control": "no-cache",
        },
      });
      if (res.status === 401) {
        setIsAuthenticated(false);
        setIsSuperAdmin(false);
        setAdminUser(null);
        return;
      }
      const d = await res.json();
      setIsAuthenticated(Boolean(d.authenticated));
      setIsSuperAdmin(Boolean(d.isSuperAdmin));
      if (d.user) setAdminUser(d.user);
    } catch {
      setIsAuthenticated(false);
      setIsSuperAdmin(false);
    } finally {
      setCheckingAuth(false);
    }
  }, []);

  useEffect(() => {
    void checkAdminAccess();
  }, [checkAdminAccess]);

  const fetchOverview = useCallback(async () => {
    if (!isSuperAdmin) return;
    setLoadingOverview(true);
    try {
      const res = await fetch(`/api/admin/overview?t=${Date.now()}`, {
        headers: authHeaders(),
      });
      if (res.ok) setOverview(await res.json());
    } catch {
      /* silent */
    } finally {
      setLoadingOverview(false);
    }
  }, [isSuperAdmin, authHeaders]);

  const fetchSaasData = useCallback(async () => {
    if (!isSuperAdmin) return;
    setLoadingSaas(true);
    try {
      const res = await fetch(`/api/admin/saas?t=${Date.now()}`, {
        headers: authHeaders(),
      });
      if (res.ok) {
        const d = await res.json();
        if (d.settings) setSaasSettings(d.settings);
        if (Array.isArray(d.plans)) setPlans(d.plans);
        if (Array.isArray(d.requests)) setRequests(d.requests);
        if (Array.isArray(d.payments)) setPayments(d.payments);
        setPendingRequestsCount(Number(d.pendingRequestsCount || 0));
      }
    } catch {
      /* silent */
    } finally {
      setLoadingSaas(false);
    }
  }, [isSuperAdmin, authHeaders]);

  const refreshAll = useCallback(() => {
    void fetchOverview();
    void fetchSaasData();
  }, [fetchOverview, fetchSaasData]);

  useEffect(() => {
    if (isSuperAdmin) {
      refreshAll();
    }
  }, [isSuperAdmin, refreshAll]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loggingIn) return;
    const trimmed = loginEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setLoginError("Escribe tu correo de administrador.");
      return;
    }
    if (!loginPassword) {
      setLoginError("Escribe tu contraseña de administrador.");
      return;
    }

    setLoggingIn(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/auth/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmed,
          password: loginPassword,
          purpose: "admin_signin",
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          d.error || "Correo o contraseña de administrador incorrectos."
        );
      }

      if (d.token) setSessionToken(d.token);
      setLoginPassword("");
      setIsAuthenticated(true);
      setIsSuperAdmin(true);
      if (d.user) {
        setAdminUser({
          id: Number(d.user.id),
          email: String(d.user.email),
          name:
            [d.user.firstName, d.user.lastName].filter(Boolean).join(" ") ||
            "Administrador",
        });
      }
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : "No se pudo iniciar sesión."
      );
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async (stayInAdminLogin = false) => {
    setLoggingOut(true);
    try {
      const token = getSessionToken();
      if (token) {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: { authorization: `Bearer ${token}` },
          credentials: "include",
        });
      }
    } catch {}
    clearUserLocalCache();
    setSessionToken(null);
    setIsAuthenticated(false);
    setIsSuperAdmin(false);
    setAdminUser(null);
    setLoggingOut(false);
    if (!stayInAdminLogin) {
      router.replace("/signin");
    }
  };

  const handleTabChange = (tab: AdminTab) => {
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
  };

  if (checkingAuth) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-black text-white">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={32} className="animate-spin text-white" />
          <p className="text-xs font-bold uppercase tracking-widest text-slate-300">
            Verificando seguridad…
          </p>
        </div>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-black p-5 text-white antialiased">
        <div className="kalu-adm-card w-full max-w-md rounded-3xl p-7 space-y-6">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => router.push("/signin")}
              className="kalu-adm-silver-btn inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-white"
            >
              <ArrowLeft size={14} /> Inicio
            </button>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/50 bg-emerald-600/20 px-3 py-1 text-[10px] font-bold uppercase text-white">
              <Shield size={12} /> Acceso Privado
            </span>
          </div>

          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-b from-[#16a34a] to-[#15803d] border border-[#4ade80] flex items-center justify-center">
              <ShieldCheck size={28} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white">
              Panel Administrador
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed">
              Inicia sesión con tus credenciales maestras de KaluPOS.
            </p>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-200 block">
                Correo de administrador
              </label>
              <div className="relative">
                <Mail
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300"
                />
                <input
                  type="email"
                  required
                  autoFocus
                  value={loginEmail}
                  onChange={(e) => {
                    setLoginEmail(e.target.value);
                    setLoginError(null);
                  }}
                  placeholder="tu-correo-admin@ejemplo.com"
                  className="kalu-adm-input w-full rounded-xl pl-10 pr-4 py-3 text-sm text-white outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-200 block">
                Contraseña de administrador
              </label>
              <div className="relative">
                <Lock
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={loginPassword}
                  onChange={(e) => {
                    setLoginPassword(e.target.value);
                    setLoginError(null);
                  }}
                  placeholder="Tu contraseña maestra…"
                  className="kalu-adm-input w-full rounded-xl pl-10 pr-11 py-3 text-sm text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 hover:text-white p-1"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {loginError && (
              <div className="rounded-xl border border-red-400/50 bg-red-500/15 px-3.5 py-2.5 text-center text-xs font-semibold text-red-200">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="kalu-adm-green-btn w-full rounded-xl py-3.5 text-sm font-bold uppercase tracking-wider text-white flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loggingIn ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Ingresando…
                </>
              ) : (
                <>
                  <span>Entrar al Panel Admin</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>
        </div>

        <AdminGlobalStyles />
      </main>
    );
  }

  if (!isSuperAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-black p-5 text-white antialiased">
        <div className="kalu-adm-card w-full max-w-md rounded-3xl p-8 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-red-500/20 border border-red-400/50 flex items-center justify-center">
            <Lock size={30} className="text-red-200" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-white">
              Acceso Restringido
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Esta sesión ({adminUser?.email}) pertenece a una cuenta de negocio
              y no tiene permisos de administrador.
            </p>
          </div>
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => router.replace("/")}
              className="kalu-adm-green-btn w-full rounded-xl py-3.5 text-sm font-bold text-white"
            >
              Volver a mi panel POS
            </button>
            <button
              type="button"
              disabled={loggingOut}
              onClick={() => void handleLogout(true)}
              className="kalu-adm-silver-btn w-full rounded-xl py-3 text-xs font-bold text-white"
            >
              {loggingOut
                ? "Cerrando sesión…"
                : "Cambiar a cuenta Administrador"}
            </button>
          </div>
        </div>

        <AdminGlobalStyles />
      </main>
    );
  }

  const activeNav =
    NAV_ITEMS.find((item) => item.id === activeTab) || NAV_ITEMS[0];

  const adminInitials = (adminUser?.name || "AD")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between py-5">
      <div className="px-5 overflow-y-auto custom-scrollbar">
        <div className="mb-7 space-y-2">
          {!logoError ? (
            <div className="flex items-center justify-center w-full rounded-2xl bg-black border border-slate-200/25 px-3 py-2">
              <img
                src={LOGO_IMAGE_URL}
                alt="KaluPOS"
                onError={() => setLogoError(true)}
                className="h-12 w-auto max-w-[185px] object-contain"
              />
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-b from-[#16a34a] to-[#15803d] border border-[#4ade80] text-lg font-bold text-white">
                K
              </div>
              <div>
                <h2 className="text-lg font-bold tracking-tight text-white">
                  KaluPOS
                </h2>
                <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">
                  Administración
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-600/15 py-1.5 text-[10px] font-bold uppercase tracking-widest text-white">
            <Shield size={12} />
            <span>Panel Super Administrador</span>
          </div>
        </div>

        <nav className="flex flex-col gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const showBadge =
              item.id === "solicitudes" && pendingRequestsCount > 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabChange(item.id)}
                style={
                  isActive
                    ? {
                        background:
                          "linear-gradient(135deg, rgba(0, 230, 118, 0.34) 0%, rgba(226, 232, 240, 0.14) 100%)",
                        borderColor: "rgba(0, 230, 118, 0.78)",
                        boxShadow:
                          "inset 0 1px 0 rgba(255,255,255,0.32), 0 6px 20px rgba(0,230,118,0.22)",
                      }
                    : undefined
                }
                className={`flex items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-sm font-bold border transition-all duration-200 backdrop-blur-md text-white ${
                  isActive
                    ? ""
                    : "border-transparent bg-transparent hover:bg-slate-200/10 hover:border-slate-200/20"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    size={18}
                    className={isActive ? "text-white" : "text-slate-300"}
                  />
                  <span className="text-white">{item.label}</span>
                </span>
                {showBadge && (
                  <span className="rounded-full bg-amber-500 text-black text-[10px] font-black px-2 py-0.5">
                    {pendingRequestsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="px-5 border-t border-slate-200/15 pt-4 space-y-3">
        <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-br from-slate-200/12 via-slate-400/5 to-emerald-500/10 border border-slate-200/20 p-3 backdrop-blur-xl">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#16a34a] to-[#15803d] border border-[#4ade80] text-xs font-bold text-white">
            {adminInitials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-white">
              {adminUser?.name || "Administrador"}
            </p>
            <p className="truncate text-[10px] text-slate-300 font-medium">
              {adminUser?.email}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleLogout(false)}
          disabled={loggingOut}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-400/35 bg-red-500/15 py-2.5 text-xs font-bold text-white backdrop-blur-md transition hover:bg-red-500/25 disabled:opacity-50"
        >
          <LogOut size={15} className="text-red-300" />
          <span className="text-white">
            {loggingOut ? "Saliendo…" : "Cerrar sesión"}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden select-none bg-black text-white antialiased">
      <aside className="hidden lg:flex w-72 flex-col border-r border-slate-200/20 shrink-0">
        <SidebarContent />
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden relative bg-black min-w-0">
        <header className="flex h-16 items-center justify-between border-b border-slate-200/20 px-4 lg:hidden z-40 text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/25 bg-slate-200/10 text-white"
            >
              <Menu size={20} />
            </button>
            <span className="text-base font-bold text-white">
              {activeNav.label}
            </span>
          </div>
          <button
            type="button"
            onClick={refreshAll}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/25 bg-slate-200/10 text-white"
          >
            <RefreshCw
              size={16}
              className={loadingOverview || loadingSaas ? "animate-spin" : ""}
            />
          </button>
        </header>

        {toast && (
          <div className="fixed top-5 right-5 z-50 max-w-sm w-[calc(100%-2.5rem)] kalu-adm-modal rounded-2xl p-3.5 flex items-center gap-3 animate-in fade-in slide-in-from-top-3">
            {toast.type === "ok" ? (
              <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle size={18} className="text-red-300 shrink-0" />
            )}
            <p className="text-xs font-semibold text-white flex-1">
              {toast.text}
            </p>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-slate-300 hover:text-white"
            >
              <X size={14} />
            </button>
          </div>
        )}

        <main className="flex-1 overflow-y-auto custom-scrollbar bg-black px-4 sm:px-6 lg:px-8 py-6">
          <div className="max-w-7xl mx-auto space-y-6 pb-12">
            {activeTab === "ingresos" && (
              <IngresosTab
                overview={overview}
                loadingOverview={loadingOverview}
                saasSettings={saasSettings}
                pendingRequestsCount={pendingRequestsCount}
                onRefresh={refreshAll}
                onGoToSolicitudes={() => setActiveTab("solicitudes")}
                onGoToUsers={(filter = "all") => {
                  setUserInitialFilter(filter);
                  setActiveTab("usuarios");
                }}
              />
            )}

            {activeTab === "usuarios" && (
              <UsuariosTab
                adminUserId={adminUser?.id}
                initialStatusFilter={userInitialFilter}
                authHeaders={authHeaders}
                onShowToast={showToast}
                onDataChanged={refreshAll}
              />
            )}

            {activeTab === "planes" && (
              <PlanesTab
                saasSettings={saasSettings}
                plans={plans}
                loadingSaas={loadingSaas}
                authHeaders={authHeaders}
                onShowToast={showToast}
                onRefreshSaas={() => void fetchSaasData()}
              />
            )}

            {activeTab === "pos_ventas" && (
              <PosVentasTab authHeaders={authHeaders} onShowToast={showToast} />
            )}

            {activeTab === "solicitudes" && (
              <SolicitudesTab
                requests={requests}
                loadingSaas={loadingSaas}
                authHeaders={authHeaders}
                onShowToast={showToast}
                onRefreshAll={refreshAll}
                onPreviewReceipt={(url) => setReceiptPreviewUrl(url)}
              />
            )}

            {activeTab === "pagos" && (
              <PagosTab
                payments={payments}
                plans={plans}
                authHeaders={authHeaders}
                onShowToast={showToast}
                onRefreshAll={refreshAll}
                onPreviewReceipt={(url) => setReceiptPreviewUrl(url)}
              />
            )}

            {activeTab === "soporte" && <SoporteTab />}

            {activeTab === "config" && (
              <ConfigTab
                adminUser={adminUser}
                loggingOut={loggingOut}
                onGoToPos={() => router.push("/")}
                onLogout={() => void handleLogout(false)}
              />
            )}
          </div>
        </main>
      </div>

      {/* MENÚ DESLIZABLE MÓVIL */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity animate-in fade-in"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <aside className="relative w-[80%] max-w-sm h-full border-r border-slate-200/25 bg-black shadow-2xl animate-in slide-in-from-left duration-300">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(false)}
              className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full bg-slate-200/15 text-white hover:bg-slate-200/25 z-10"
            >
              <X size={18} />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* VISOR GLOBAL DE COMPROBANTE */}
      {receiptPreviewUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setReceiptPreviewUrl(null)}
        >
          <div
            className="relative max-w-xl w-full rounded-3xl overflow-hidden border border-white/25 bg-black p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setReceiptPreviewUrl(null)}
              className="absolute top-4 right-4 kalu-adm-silver-btn p-2 rounded-full text-white"
            >
              <X size={18} />
            </button>
            <img
              src={receiptPreviewUrl}
              alt="Comprobante de pago"
              className="w-full max-h-[80vh] object-contain rounded-2xl"
            />
          </div>
        </div>
      )}

      <AdminGlobalStyles />
    </div>
  );
}

function AdminGlobalStyles() {
  return (
    <style jsx global>{`
      .kalu-adm-card {
        background: linear-gradient(
          145deg,
          rgba(255, 255, 255, 0.09) 0%,
          rgba(203, 213, 225, 0.04) 65%,
          rgba(0, 230, 118, 0.04) 100%
        );
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
        border: 1px solid rgba(226, 232, 240, 0.2);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14),
          0 8px 24px rgba(0, 0, 0, 0.55);
      }
      .kalu-adm-card-highlight {
        background: linear-gradient(
          145deg,
          rgba(22, 163, 74, 0.25) 0%,
          rgba(255, 255, 255, 0.06) 100%
        );
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
        border: 1px solid rgba(74, 222, 128, 0.6);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
      }
      .kalu-adm-input {
        background: rgba(0, 0, 0, 0.45);
        border: 1px solid rgba(226, 232, 240, 0.22);
        color: #ffffff;
      }
      .kalu-adm-input::placeholder {
        color: rgba(203, 213, 225, 0.45);
      }
      .kalu-adm-input:focus {
        border-color: #4ade80;
        background: rgba(0, 0, 0, 0.6);
      }
      .kalu-adm-silver-btn {
        background: linear-gradient(
          180deg,
          rgba(255, 255, 255, 0.15) 0%,
          rgba(148, 163, 184, 0.09) 100%
        );
        border: 1px solid rgba(226, 232, 240, 0.28);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
      }
      .kalu-adm-silver-btn:hover {
        background: linear-gradient(
          180deg,
          rgba(255, 255, 255, 0.23) 0%,
          rgba(148, 163, 184, 0.15) 100%
        );
        border-color: rgba(255, 255, 255, 0.48);
      }
      .kalu-adm-green-btn {
        background: linear-gradient(180deg, #16a34a 0%, #15803d 100%);
        border: 1px solid #4ade80;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28),
          0 4px 14px rgba(22, 163, 74, 0.28);
      }
      .kalu-adm-green-btn:hover {
        background: linear-gradient(180deg, #22c55e 0%, #16a34a 100%);
      }
      .kalu-adm-red-btn {
        background: linear-gradient(180deg, #dc2626 0%, #991b1b 100%);
        border: 1px solid #f87171;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22),
          0 4px 14px rgba(220, 38, 38, 0.25);
      }
      .kalu-adm-red-btn:hover {
        background: linear-gradient(180deg, #ef4444 0%, #b91c1c 100%);
      }
      .kalu-adm-modal {
        background: linear-gradient(
          165deg,
          rgba(22, 26, 32, 0.98) 0%,
          rgba(9, 11, 14, 0.99) 100%
        );
        border: 1px solid rgba(226, 232, 240, 0.26);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16),
          0 24px 64px rgba(0, 0, 0, 0.88);
      }
    `}</style>
  );
}