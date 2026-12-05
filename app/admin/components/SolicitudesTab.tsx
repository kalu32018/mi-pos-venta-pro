"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Inbox,
  Loader2,
  Receipt,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { SubscriptionRequestRow, fmtDate, fmtMoney } from "./adminTypes";

interface SolicitudesTabProps {
  requests: SubscriptionRequestRow[];
  loadingSaas: boolean;
  authHeaders: () => Record<string, string>;
  onShowToast: (type: "ok" | "error", text: string) => void;
  onRefreshAll: () => void;
  onPreviewReceipt: (url: string) => void;
}

export default function SolicitudesTab({
  requests,
  loadingSaas,
  authHeaders,
  onShowToast,
  onRefreshAll,
  onPreviewReceipt,
}: SolicitudesTabProps) {
  const [requestFilter, setRequestFilter] = useState<
    "pending" | "approved" | "rejected" | "all"
  >("pending");
  const [reviewingReqId, setReviewingReqId] = useState<number | null>(null);

  const filteredRequests = requests.filter((r) =>
    requestFilter === "all" ? true : r.status === requestFilter
  );

  const handleReviewRequest = async (
    reqRow: SubscriptionRequestRow,
    decision: "approve" | "reject"
  ) => {
    setReviewingReqId(reqRow.id);
    try {
      const res = await fetch("/api/admin/saas", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          action: "review_request",
          requestId: reqRow.id,
          decision,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Error al procesar solicitud.");

      onShowToast(
        "ok",
        d.message ||
          (decision === "approve"
            ? "Solicitud aprobada y plan activado."
            : "Solicitud rechazada.")
      );
      onRefreshAll();
    } catch (err) {
      onShowToast(
        "error",
        err instanceof Error ? err.message : "No se pudo procesar."
      );
    } finally {
      setReviewingReqId(null);
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Solicitudes de Activación
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Revisa los comprobantes enviados por tus clientes y activa su plan
            en un clic.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefreshAll}
          className="kalu-adm-silver-btn self-start sm:self-auto px-4 py-2.5 rounded-xl text-xs font-bold text-white flex items-center gap-2"
        >
          <RefreshCw size={14} className={loadingSaas ? "animate-spin" : ""} />
          Actualizar
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {(
          [
            { key: "pending", label: "Pendientes" },
            { key: "approved", label: "Aprobadas" },
            { key: "rejected", label: "Rechazadas" },
            { key: "all", label: "Todas" },
          ] as const
        ).map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setRequestFilter(f.key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
              requestFilter === f.key
                ? "kalu-adm-green-btn text-white"
                : "kalu-adm-silver-btn text-slate-200"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filteredRequests.length === 0 ? (
        <div className="kalu-adm-card rounded-3xl p-12 text-center space-y-2">
          <Inbox size={40} className="mx-auto text-slate-400 opacity-60" />
          <p className="text-sm font-bold text-white">
            No hay solicitudes en esta categoría
          </p>
          <p className="text-xs text-slate-400">
            Cuando un cliente suba su comprobante de pago desde su panel,
            aparecerá aquí al instante.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredRequests.map((req) => {
            const busy = reviewingReqId === req.id;
            const isPending = req.status === "pending";
            return (
              <div
                key={req.id}
                className="kalu-adm-card rounded-3xl p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-base font-bold text-white truncate">
                      {req.businessName || req.userName}
                    </p>
                    <p className="text-xs text-slate-300 truncate">
                      {req.userEmail}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Enviado: {fmtDate(req.createdAt)} · Método:{" "}
                      {req.paymentMethod}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${
                      req.status === "approved"
                        ? "bg-emerald-600/25 border-emerald-400/60 text-white"
                        : req.status === "rejected"
                        ? "bg-red-500/20 border-red-400/60 text-red-200"
                        : "bg-amber-500/20 border-amber-400/60 text-amber-200"
                    }`}
                  >
                    {req.status === "approved"
                      ? "Aprobada"
                      : req.status === "rejected"
                      ? "Rechazada"
                      : "Pendiente"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-2xl bg-black/45 border border-white/15 p-3">
                    <p className="text-[10px] text-slate-400 uppercase font-bold">
                      Plan Solicitado
                    </p>
                    <p className="text-white font-bold mt-0.5">
                      {req.planName}
                    </p>
                    <p className="text-[11px] text-emerald-300">
                      {req.billingCycle === "annual"
                        ? "Anual (365 días)"
                        : "Mensual (30 días)"}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-black/45 border border-white/15 p-3">
                    <p className="text-[10px] text-slate-400 uppercase font-bold">
                      Monto
                    </p>
                    <p className="text-white font-mono text-base font-bold mt-0.5">
                      {fmtMoney(req.amount)}
                    </p>
                  </div>
                </div>

                {req.userNote && (
                  <p className="text-xs text-slate-300 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                    Nota del cliente: {req.userNote}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/15">
                  {req.receiptUrl && (
                    <button
                      type="button"
                      onClick={() => onPreviewReceipt(req.receiptUrl)}
                      className="kalu-adm-silver-btn px-3.5 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5"
                    >
                      <Receipt size={13} /> Ver comprobante
                    </button>
                  )}

                  {isPending && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleReviewRequest(req, "approve")}
                        className="flex-1 kalu-adm-green-btn px-4 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        {busy ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <CheckCircle2 size={14} />
                        )}
                        Aprobar y Activar
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleReviewRequest(req, "reject")}
                        className="kalu-adm-red-btn px-3.5 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <XCircle size={14} /> Rechazar
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}