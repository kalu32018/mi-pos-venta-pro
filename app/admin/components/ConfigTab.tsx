"use client";

import React from "react";
import {
  Loader2,
  Lock,
  LogOut,
  Shield,
  ShieldCheck,
  Store,
} from "lucide-react";

interface ConfigTabProps {
  adminUser: {
    id: number;
    email: string;
    name: string;
  } | null;
  loggingOut: boolean;
  onGoToPos: () => void;
  onLogout: () => void;
}

export default function ConfigTab({
  adminUser,
  loggingOut,
  onGoToPos,
  onLogout,
}: ConfigTabProps) {
  return (
    <div className="space-y-5 max-w-2xl animate-in fade-in duration-200">
      <div className="border-b border-white/15 pb-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Configuración del Administrador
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
          Seguridad de la cuenta maestra y control de sesión.
        </p>
      </div>

      <div className="kalu-adm-card rounded-3xl p-5 space-y-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600/25 border border-emerald-400/55 flex items-center justify-center">
            <ShieldCheck size={24} className="text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-base font-bold text-white truncate">
              {adminUser?.name}
            </p>
            <p className="text-xs text-slate-300 truncate">
              {adminUser?.email}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/15 text-xs">
          <div className="rounded-2xl bg-white/5 border border-white/15 p-3.5">
            <p className="text-slate-300 uppercase text-[10px] font-bold">
              Protección de Credenciales
            </p>
            <p className="text-white font-bold mt-1 flex items-center gap-1.5">
              <Lock size={13} /> Secrets en Servidor Activos
            </p>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/15 p-3.5">
            <p className="text-slate-300 uppercase text-[10px] font-bold">
              Política de Privacidad
            </p>
            <p className="text-white font-bold mt-1 flex items-center gap-1.5">
              <Shield size={13} /> Contraseñas 100% Ocultas
            </p>
          </div>
        </div>
      </div>

      <div className="kalu-adm-card rounded-3xl p-5 flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={onGoToPos}
          className="flex-1 kalu-adm-silver-btn py-3.5 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2"
        >
          <Store size={16} /> Ver vista POS
        </button>
        <button
          type="button"
          disabled={loggingOut}
          onClick={onLogout}
          className="flex-1 kalu-adm-red-btn py-3.5 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loggingOut ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <LogOut size={16} />
          )}
          {loggingOut ? "Cerrando sesión…" : "Cerrar sesión"}
        </button>
      </div>
    </div>
  );
}