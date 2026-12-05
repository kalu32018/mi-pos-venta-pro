"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Ban,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  Loader2,
  Mail,
  RefreshCw,
  Search,
  Send,
  Shield,
  Store,
  Trash2,
  UserCheck,
  Users,
  UserX,
  X,
} from "lucide-react";
import {
  AdminUserRow,
  EmailQuotaInfo,
  PAGE_LIMIT,
  UserStatusFilter,
  fmtDate,
} from "./adminTypes";

interface UsuariosTabProps {
  adminUserId?: number;
  initialStatusFilter: UserStatusFilter;
  authHeaders: () => Record<string, string>;
  onShowToast: (type: "ok" | "error", text: string) => void;
  onDataChanged: () => void;
}

export default function UsuariosTab({
  adminUserId,
  initialStatusFilter,
  authHeaders,
  onShowToast,
  onDataChanged,
}: UsuariosTabProps) {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [emailQuota, setEmailQuota] = useState<EmailQuotaInfo>({
    sentToday: 0,
    registerToday: 0,
    resetToday: 0,
    limit: 300,
    remaining: 300,
  });
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [userStatusFilter, setUserStatusFilter] =
    useState<UserStatusFilter>(initialStatusFilter);
  const [userPage, setUserPage] = useState(1);
  const [userTotal, setUserTotal] = useState(0);
  const [userTotalPages, setUserTotalPages] = useState(1);

  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [userToDelete, setUserToDelete] = useState<AdminUserRow | null>(null);

  useEffect(() => {
    setUserStatusFilter(initialStatusFilter);
    setUserPage(1);
  }, [initialStatusFilter]);

  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const params = new URLSearchParams({
        page: String(userPage),
        limit: String(PAGE_LIMIT),
        status: userStatusFilter,
        t: String(Date.now()),
      });
      if (userSearch.trim()) params.set("search", userSearch.trim());

      const res = await fetch(`/api/admin/users?${params.toString()}`, {
        headers: authHeaders(),
      });
      if (res.ok) {
        const d = await res.json();
        setUsers(Array.isArray(d.users) ? d.users : []);
        if (d.emailQuota) setEmailQuota(d.emailQuota);
        setUserTotal(Number(d.pagination?.total || 0));
        setUserTotalPages(Number(d.pagination?.totalPages || 1));
      }
    } catch {
      /* silent */
    } finally {
      setLoadingUsers(false);
    }
  }, [userPage, userStatusFilter, userSearch, authHeaders]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchUsers();
    }, 220);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  const handleToggleSuspend = async (u: AdminUserRow) => {
    setActionLoadingId(u.id);
    const nextStatus = u.accountStatus === "suspended" ? "active" : "suspended";
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ userId: u.id, accountStatus: nextStatus }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Error al actualizar usuario");

      onShowToast(
        "ok",
        nextStatus === "suspended"
          ? `Cuenta "${u.fullName}" suspendida.`
          : `Cuenta "${u.fullName}" reactivada.`
      );
      void fetchUsers();
      onDataChanged();
    } catch (err) {
      onShowToast(
        "error",
        err instanceof Error ? err.message : "No se pudo actualizar la cuenta."
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    setActionLoadingId(userToDelete.id);
    try {
      const res = await fetch(`/api/admin/users?id=${userToDelete.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ userId: userToDelete.id }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "No se pudo eliminar la cuenta.");

      onShowToast(
        "ok",
        `Usuario "${userToDelete.fullName}" eliminado por completo.`
      );
      setUserToDelete(null);
      void fetchUsers();
      onDataChanged();
    } catch (err) {
      onShowToast(
        "error",
        err instanceof Error ? err.message : "Error al eliminar la cuenta."
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const quotaPct = Math.min(
    100,
    Math.round((emailQuota.sentToday / Math.max(1, emailQuota.limit)) * 100)
  );
  const quotaBarColor =
    quotaPct >= 95
      ? "bg-red-500"
      : quotaPct >= 75
      ? "bg-amber-400"
      : "bg-emerald-500";

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/15 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Gestión de Usuarios
            </h1>
            <span
              title="KaluPOS Bolivia"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-200"
            >
              <span className="inline-flex flex-col h-3 w-4 overflow-hidden rounded-[2px] border border-white/25 shrink-0">
                <span className="flex-1 bg-[#dc2626]" />
                <span className="flex-1 bg-[#facc15]" />
                <span className="flex-1 bg-[#16a34a]" />
              </span>
              <span>BO</span>
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Privacidad protegida: las contraseñas están encriptadas y nunca se
            muestran. Total encontrados:{" "}
            <strong className="text-white font-mono">{userTotal}</strong>
          </p>
        </div>
        <button
          type="button"
          onClick={() => void fetchUsers()}
          className="kalu-adm-silver-btn self-start sm:self-auto px-4 py-2.5 rounded-xl text-xs font-bold text-white flex items-center gap-2"
        >
          <RefreshCw size={14} className={loadingUsers ? "animate-spin" : ""} />
          Actualizar
        </button>
      </div>

      {/* MONITOR DE CUPO DIARIO DE CORREOS (BREVO 300/DÍA) */}
      <div
        className={`rounded-3xl p-4 sm:p-5 space-y-3 ${
          emailQuota.remaining === 0
            ? "kalu-adm-card border-red-400/70"
            : quotaPct >= 75
            ? "kalu-adm-card border-amber-400/60"
            : "kalu-adm-card"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                emailQuota.remaining === 0
                  ? "bg-red-500/20 border-red-400/55 text-red-200"
                  : "bg-emerald-600/20 border-emerald-400/50 text-white"
              }`}
            >
              <Send size={18} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-white">
                  Cupo Diario de Correos (Brevo)
                </h2>
                {emailQuota.remaining === 0 ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-red-500/25 border border-red-400/60 text-red-200">
                    <AlertTriangle size={10} /> Tope alcanzado · Pausado hasta
                    mañana
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-emerald-600/25 border border-emerald-400/55 text-white">
                    Quedan {emailQuota.remaining} disponibles hoy
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Registros hoy:{" "}
                <strong className="text-white font-mono">
                  {emailQuota.registerToday}
                </strong>{" "}
                · Recuperaciones hoy:{" "}
                <strong className="text-white font-mono">
                  {emailQuota.resetToday}
                </strong>{" "}
                · Límite de recuperación: máx. 2 intentos / 24h por usuario
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right shrink-0">
            <p className="text-lg sm:text-xl font-bold text-white font-mono">
              {emailQuota.sentToday}{" "}
              <span className="text-slate-400 text-sm">
                / {emailQuota.limit}
              </span>
            </p>
            <p className="text-[11px] text-slate-300 font-semibold">
              {quotaPct}% usado hoy
            </p>
          </div>
        </div>

        <div className="h-2 w-full rounded-full bg-white/10 border border-white/15 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${quotaBarColor}`}
            style={{ width: `${quotaPct}%` }}
          />
        </div>
      </div>

      {/* BUSCADOR Y FILTROS */}
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300"
          />
          <input
            type="text"
            value={userSearch}
            onChange={(e) => {
              setUserSearch(e.target.value);
              setUserPage(1);
            }}
            placeholder="Buscar por correo electrónico, nombre o negocio…"
            className="kalu-adm-input w-full rounded-2xl pl-10 pr-4 py-3 text-sm text-white outline-none"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {(
            [
              { key: "all", label: "Todos" },
              { key: "active", label: "Activos" },
              { key: "inactive15", label: "Inactivos (+15 días)" },
              { key: "suspended", label: "Suspendidos" },
            ] as const
          ).map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => {
                setUserStatusFilter(f.key);
                setUserPage(1);
              }}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                userStatusFilter === f.key
                  ? "kalu-adm-green-btn text-white"
                  : "kalu-adm-silver-btn text-slate-200 hover:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* TABLA DE USUARIOS */}
      <div className="kalu-adm-card rounded-3xl overflow-hidden">
        {loadingUsers ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 size={32} className="animate-spin text-white" />
            <p className="text-xs font-semibold text-slate-300">
              Cargando lista de usuarios…
            </p>
          </div>
        ) : users.length === 0 ? (
          <div className="py-16 text-center space-y-2 px-4">
            <Users size={38} className="mx-auto text-slate-400 opacity-60" />
            <p className="text-sm font-bold text-slate-200">
              No se encontraron usuarios con este filtro
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse min-w-[920px]">
              <thead>
                <tr className="border-b border-white/15 bg-white/[0.06] text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  <th className="py-3.5 pl-5 pr-3 w-14">#</th>
                  <th className="py-3.5 px-3">Correo electrónico</th>
                  <th className="py-3.5 px-3">Nombre del negocio</th>
                  <th className="py-3.5 px-3">Plan</th>
                  <th className="py-3.5 px-3">Estado</th>
                  <th className="py-3.5 px-3">Fecha de registro</th>
                  <th className="py-3.5 pl-3 pr-5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-xs sm:text-sm">
                {users.map((u, idx) => {
                  const rowNum = (userPage - 1) * PAGE_LIMIT + idx + 1;
                  const isSelf =
                    u.id === adminUserId || u.role === "superadmin";
                  const busy = actionLoadingId === u.id;
                  const planClean = (u.planName || "Gratis").trim();
                  const hasPaidPlan =
                    planClean.length > 0 &&
                    planClean.toLowerCase() !== "gratis" &&
                    planClean.toLowerCase() !== "prueba gratis" &&
                    planClean.toLowerCase() !== "sin plan";

                  return (
                    <tr
                      key={u.id}
                      className="hover:bg-white/[0.04] transition-colors"
                    >
                      <td className="py-3.5 pl-5 pr-3 font-mono text-xs font-bold text-slate-300 align-middle">
                        {rowNum}
                      </td>

                      <td className="py-3.5 px-3 align-middle">
                        <div className="min-w-0 max-w-[240px]">
                          <p className="font-bold text-white truncate flex items-center gap-1.5">
                            <Mail
                              size={13}
                              className="text-slate-300 shrink-0"
                            />
                            <span className="truncate">{u.email}</span>
                          </p>
                          <p className="text-[11px] text-slate-300 truncate mt-0.5">
                            {u.fullName}
                          </p>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 align-middle">
                        {u.businessName ? (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-white max-w-[200px] truncate">
                            <Store
                              size={13}
                              className="text-slate-300 shrink-0"
                            />
                            <span className="truncate">{u.businessName}</span>
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 italic">
                            Sin negocio
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                        {u.role === "superadmin" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-600/25 border border-emerald-400/55 text-white">
                            <Shield size={11} /> Maestro
                          </span>
                        ) : hasPaidPlan ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-600/30 border border-emerald-400/60 text-white">
                            <Crown size={11} /> {planClean}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/10 border border-white/20 text-slate-200">
                            {planClean}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                        {u.role === "superadmin" ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-600/30 border border-emerald-400/60 text-white">
                            <Shield size={11} /> SuperAdmin
                          </span>
                        ) : u.activityStatus === "suspended" ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-500/20 border border-red-400/55 text-red-200">
                            <Ban size={11} /> Suspendido
                          </span>
                        ) : u.activityStatus === "inactive_15d" ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/20 border border-amber-400/60 text-amber-200">
                            <Clock size={11} /> Inactivo ({u.daysInactive}d)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-600/25 border border-emerald-400/55 text-white">
                            <UserCheck size={11} /> Activo
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                        <p className="text-xs font-mono font-bold text-white flex items-center gap-1.5">
                          <CalendarDays size={12} className="text-slate-300" />
                          {fmtDate(u.createdAt)}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Último uso:{" "}
                          {u.daysInactive === 0
                            ? "Hoy"
                            : `Hace ${u.daysInactive}d`}
                        </p>
                      </td>

                      <td className="py-3.5 pl-3 pr-5 align-middle text-right whitespace-nowrap">
                        {isSelf ? (
                          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                            Cuenta actual
                          </span>
                        ) : (
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleToggleSuspend(u)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition disabled:opacity-50 ${
                                u.accountStatus === "suspended"
                                  ? "kalu-adm-green-btn text-white"
                                  : "kalu-adm-silver-btn text-white"
                              }`}
                            >
                              {busy ? (
                                <Loader2 size={12} className="animate-spin" />
                              ) : u.accountStatus === "suspended" ? (
                                <CheckCircle2 size={12} />
                              ) : (
                                <Ban size={12} />
                              )}
                              {u.accountStatus === "suspended"
                                ? "Reactivar"
                                : "Suspender"}
                            </button>

                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setUserToDelete(u)}
                              className="kalu-adm-red-btn px-3 py-1.5 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5 transition disabled:opacity-50"
                            >
                              <Trash2 size={12} />
                              Eliminar
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {userTotalPages > 1 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <span className="text-xs text-slate-300 font-mono">
            Página {userPage} de {userTotalPages} · {userTotal} usuarios en
            total
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={userPage <= 1}
              onClick={() => setUserPage((p) => Math.max(1, p - 1))}
              className="kalu-adm-silver-btn px-3.5 py-2 rounded-xl text-xs font-bold text-white disabled:opacity-35 flex items-center gap-1"
            >
              <ChevronLeft size={14} /> Anterior
            </button>
            <button
              type="button"
              disabled={userPage >= userTotalPages}
              onClick={() =>
                setUserPage((p) => Math.min(userTotalPages, p + 1))
              }
              className="kalu-adm-silver-btn px-3.5 py-2 rounded-xl text-xs font-bold text-white disabled:opacity-35 flex items-center gap-1"
            >
              Siguiente <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* MODAL CONFIRMAR ELIMINACIÓN DE USUARIO */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="kalu-adm-modal w-full max-w-md rounded-3xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-red-500/20 border border-red-400/55 flex items-center justify-center shrink-0">
                  <UserX size={22} className="text-red-200" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    ¿Eliminar cuenta permanentemente?
                  </h3>
                  <p className="text-xs text-slate-300">
                    Esta acción no se puede deshacer
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUserToDelete(null)}
                className="kalu-adm-silver-btn p-1.5 rounded-lg text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="kalu-adm-card rounded-2xl p-4 space-y-1 text-xs">
              <p className="text-white font-bold text-sm">
                {userToDelete.fullName}
              </p>
              <p className="text-slate-300">{userToDelete.email}</p>
              {userToDelete.businessName && (
                <p className="text-slate-300">
                  Negocio:{" "}
                  <strong className="text-white">
                    {userToDelete.businessName}
                  </strong>
                </p>
              )}
              <p className="text-slate-400 pt-1">
                Inactividad:{" "}
                <strong className="text-white">
                  {userToDelete.daysInactive} días
                </strong>
              </p>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Se eliminarán el usuario, sus sesiones, productos, pedidos y
              configuración asociada a este negocio.
            </p>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setUserToDelete(null)}
                className="flex-1 kalu-adm-silver-btn py-3 rounded-xl text-xs font-bold text-white"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={actionLoadingId === userToDelete.id}
                onClick={() => void handleConfirmDelete()}
                className="flex-1 kalu-adm-red-btn py-3 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {actionLoadingId === userToDelete.id ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Trash2 size={14} />
                )}
                Sí, Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}