"use client";

import React from "react";
import { Inbox, RefreshCw } from "lucide-react";
import {
  OverviewData,
  SaasSettings,
  UserStatusFilter,
  fmtDate,
  fmtMoney,
} from "./adminTypes";

interface IngresosTabProps {
  overview: OverviewData | null;
  loadingOverview: boolean;
  saasSettings: SaasSettings;
  pendingRequestsCount: number;
  onRefresh: () => void;
  onGoToSolicitudes: () => void;
  onGoToUsers: (filter?: UserStatusFilter) => void;
}

export default function IngresosTab({
  overview,
  loadingOverview,
  saasSettings,
  pendingRequestsCount,
  onRefresh,
  onGoToSolicitudes,
  onGoToUsers,
}: IngresosTabProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Ingresos de la Plataforma
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Resumen financiero en tiempo real y actividad general de negocios
            registrados.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="kalu-adm-silver-btn self-start sm:self-auto px-4 py-2.5 rounded-xl text-xs font-bold text-white flex items-center gap-2"
        >
          <RefreshCw
            size={14}
            className={loadingOverview ? "animate-spin" : ""}
          />
          Actualizar
        </button>
      </div>

      {pendingRequestsCount > 0 && (
        <button
          type="button"
          onClick={onGoToSolicitudes}
          className="w-full rounded-2xl border border-amber-400/60 bg-amber-500/15 px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-amber-500/20 transition"
        >
          <div className="flex items-center gap-3">
            <Inbox size={18} className="text-amber-300 shrink-0" />
            <p className="text-xs sm:text-sm font-bold text-white">
              Tienes {pendingRequestsCount} solicitud(es) de pago pendientes por
              revisar
            </p>
          </div>
          <span className="text-xs font-bold text-amber-200 shrink-0">
            Revisar →
          </span>
        </button>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="kalu-adm-card-highlight rounded-3xl p-5 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Ingresos de Hoy
          </p>
          <p className="text-2xl sm:text-3xl font-bold text-white font-mono">
            {loadingOverview ? "…" : fmtMoney(overview?.revenue?.today ?? 0)}
          </p>
          <p className="text-[11px] text-slate-200">
            Pagos aprobados en el día actual
          </p>
        </div>

        <div className="kalu-adm-card rounded-3xl p-5 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Ingresos del Mes
          </p>
          <p className="text-2xl sm:text-3xl font-bold text-white font-mono">
            {loadingOverview ? "…" : fmtMoney(overview?.revenue?.month ?? 0)}
          </p>
          <p className="text-[11px] text-slate-300">
            Suscripciones cobradas este mes
          </p>
        </div>

        <div className="kalu-adm-card rounded-3xl p-5 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Total Acumulado
          </p>
          <p className="text-2xl sm:text-3xl font-bold text-white font-mono">
            {loadingOverview ? "…" : fmtMoney(overview?.revenue?.total ?? 0)}
          </p>
          <p className="text-[11px] text-slate-300">
            {overview?.revenue?.payments_count ?? 0} pagos confirmados
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="kalu-adm-card rounded-2xl p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
            Total Negocios
          </p>
          <p className="text-2xl font-bold text-white font-mono mt-1">
            {overview?.userStats?.total_users ?? 0}
          </p>
        </div>
        <div className="kalu-adm-card rounded-2xl p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
            Activos (menos de 15d)
          </p>
          <p className="text-2xl font-bold text-white font-mono mt-1">
            {overview?.userStats?.active_users ?? 0}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onGoToUsers("inactive15")}
          className="kalu-adm-card hover:border-amber-400/60 rounded-2xl p-4 text-left transition"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-200">
            Inactivos (+15 días)
          </p>
          <p className="text-2xl font-bold text-white font-mono mt-1">
            {overview?.userStats?.inactive_15d_users ?? 0}
          </p>
        </button>
        <div className="kalu-adm-card rounded-2xl p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
            Prueba Gratis Actual
          </p>
          <p className="text-2xl font-bold text-emerald-400 font-mono mt-1">
            {saasSettings.trialEnabled
              ? `${saasSettings.defaultTrialDays} días`
              : "Pausada"}
          </p>
        </div>
      </div>

      <div className="kalu-adm-card rounded-3xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/15 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            Últimos negocios registrados
          </h3>
          <button
            type="button"
            onClick={() => onGoToUsers("all")}
            className="kalu-adm-silver-btn px-3 py-1.5 rounded-lg text-xs font-bold text-white"
          >
            Ver tabla completa
          </button>
        </div>
        <div className="divide-y divide-white/10">
          {(overview?.recentUsers ?? []).length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-400">
              Sin registros recientes.
            </p>
          ) : (
            (overview?.recentUsers ?? []).map((u) => (
              <div
                key={u.id}
                className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-white/[0.03]"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">
                    {[u.first_name, u.last_name].filter(Boolean).join(" ") ||
                      "Usuario"}{" "}
                    {u.business_name ? (
                      <span className="text-slate-300 font-normal">
                        · {u.business_name}
                      </span>
                    ) : null}
                  </p>
                  <p className="text-xs text-slate-300 truncate">{u.email}</p>
                </div>
                <span className="text-[11px] font-mono text-slate-300 shrink-0">
                  {fmtDate(u.created_at)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}