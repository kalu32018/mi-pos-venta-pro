"use client";

import React from "react";
import { MessageSquare, Sparkles } from "lucide-react";

export default function SoporteTab() {
  return (
    <div className="kalu-adm-card rounded-3xl p-8 sm:p-12 text-center max-w-2xl mx-auto mt-10 space-y-4 animate-in fade-in duration-200">
      <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-600/20 border border-emerald-400/50 flex items-center justify-center">
        <MessageSquare size={28} className="text-white" />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <h2 className="text-xl font-bold text-white">Chat Grupal y Soporte</h2>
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

      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
        Espacio preparado para anuncios globales a todos los negocios de KaluPOS
        y atención directa de tickets de soporte.
      </p>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white">
        <Sparkles size={12} /> Módulo listo para construir en el siguiente paso
      </span>
    </div>
  );
}