"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  Loader2,
  Plus,
  Receipt,
  X,
} from "lucide-react";
import { PaymentRow, SaasPlan, fmtDate, fmtMoney } from "./adminTypes";

interface PagosTabProps {
  payments: PaymentRow[];
  plans: SaasPlan[];
  authHeaders: () => Record<string, string>;
  onShowToast: (type: "ok" | "error", text: string) => void;
  onRefreshAll: () => void;
  onPreviewReceipt: (url: string) => void;
}

export default function PagosTab({
  payments,
  plans,
  authHeaders,
  onShowToast,
  onRefreshAll,
  onPreviewReceipt,
}: PagosTabProps) {
  const [manualPayModalOpen, setManualPayModalOpen] = useState(false);
  const [manualPayForm, setManualPayForm] = useState({
    userEmail: "",
    planId: "",
    billingCycle: "monthly" as "monthly" | "annual",
    paymentMethod: "QR",
    amount: "",
    note: "",
  });
  const [savingManualPay, setSavingManualPay] = useState(false);

  const handleOpenManualPay = () => {
    const defaultPlan = plans[0];
    setManualPayForm({
      userEmail: "",
      planId: defaultPlan ? String(defaultPlan.id) : "",
      billingCycle: "monthly",
      paymentMethod: "QR",
      amount: defaultPlan ? String(defaultPlan.priceMonthly) : "",
      note: "",
    });
    setManualPayModalOpen(true);
  };

  const handleRecordManualPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingManualPay(true);
    try {
      const res = await fetch("/api/admin/saas", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          action: "record_manual_payment",
          userEmail: manualPayForm.userEmail.trim(),
          planId: Number(manualPayForm.planId),
          billingCycle: manualPayForm.billingCycle,
          paymentMethod: manualPayForm.paymentMethod,
          amount: manualPayForm.amount,
          note: manualPayForm.note.trim(),
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "No se pudo registrar el pago.");

      onShowToast("ok", d.message || "Pago registrado y plan activado.");
      setManualPayModalOpen(false);
      onRefreshAll();
    } catch (err) {
      onShowToast(
        "error",
        err instanceof Error ? err.message : "Error al registrar el pago."
      );
    } finally {
      setSavingManualPay(false);
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Historial de Pagos
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Cada pago aprobado o registrado manualmente activa el plan del
            cliente y suma a tus Ingresos.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenManualPay}
          className="kalu-adm-green-btn self-start sm:self-auto px-4 py-2.5 rounded-xl text-xs font-bold text-white flex items-center gap-2"
        >
          <Plus size={15} /> Registrar Pago Manual
        </button>
      </div>

      <div className="kalu-adm-card rounded-3xl overflow-hidden">
        {payments.length === 0 ? (
          <div className="py-16 text-center space-y-2 px-4">
            <CreditCard
              size={38}
              className="mx-auto text-slate-400 opacity-60"
            />
            <p className="text-sm font-bold text-white">
              Aún no hay pagos registrados
            </p>
            <p className="text-xs text-slate-400">
              Puedes aprobar solicitudes o registrar un pago manual con el botón
              verde de arriba.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-white/15 bg-white/[0.06] text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  <th className="py-3.5 pl-5 pr-3">Fecha</th>
                  <th className="py-3.5 px-3">Cliente / Negocio</th>
                  <th className="py-3.5 px-3">Plan</th>
                  <th className="py-3.5 px-3">Método</th>
                  <th className="py-3.5 px-3">Monto</th>
                  <th className="py-3.5 pl-3 pr-5 text-right">Comprobante</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-xs sm:text-sm">
                {payments.map((p) => (
                  <tr
                    key={p.id}
                    className="hover:bg-white/[0.04] transition-colors"
                  >
                    <td className="py-3.5 pl-5 pr-3 font-mono text-xs text-slate-200 whitespace-nowrap">
                      {fmtDate(p.createdAt)}
                    </td>
                    <td className="py-3.5 px-3">
                      <p className="font-bold text-white truncate max-w-[220px]">
                        {p.businessName || p.userName || "Cliente"}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate max-w-[220px]">
                        {p.userEmail || "—"}
                      </p>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span className="font-bold text-white">{p.planName}</span>
                      <span className="block text-[11px] text-emerald-300">
                        {p.billingCycle === "annual" ? "Anual" : "Mensual"}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-xs text-slate-200">
                      {p.paymentMethod}
                    </td>
                    <td className="py-3.5 px-3 font-mono font-bold text-emerald-300 whitespace-nowrap">
                      {fmtMoney(p.amount)}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                      {p.receiptUrl ? (
                        <button
                          type="button"
                          onClick={() => onPreviewReceipt(p.receiptUrl)}
                          className="kalu-adm-silver-btn px-3 py-1.5 rounded-lg text-xs font-bold text-white inline-flex items-center gap-1"
                        >
                          <Receipt size={12} /> Ver
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          {p.note || "Manual"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL REGISTRAR PAGO MANUAL */}
      {manualPayModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setManualPayModalOpen(false)}
        >
          <form
            onSubmit={handleRecordManualPayment}
            onClick={(e) => e.stopPropagation()}
            className="kalu-adm-modal w-full max-w-md rounded-3xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                Registrar Pago Manual
              </h3>
              <button
                type="button"
                onClick={() => setManualPayModalOpen(false)}
                className="kalu-adm-silver-btn p-1.5 rounded-lg text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">
                  Correo del cliente registrado
                </label>
                <input
                  type="email"
                  required
                  value={manualPayForm.userEmail}
                  onChange={(e) =>
                    setManualPayForm((f) => ({
                      ...f,
                      userEmail: e.target.value,
                    }))
                  }
                  placeholder="cliente@ejemplo.com"
                  className="kalu-adm-input w-full rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">
                  Plan a activar
                </label>
                <select
                  required
                  value={manualPayForm.planId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    const found = plans.find((p) => String(p.id) === nextId);
                    setManualPayForm((f) => ({
                      ...f,
                      planId: nextId,
                      amount: found
                        ? String(
                            f.billingCycle === "annual"
                              ? found.priceAnnual
                              : found.priceMonthly
                          )
                        : f.amount,
                    }));
                  }}
                  className="kalu-adm-input w-full rounded-xl px-3.5 py-2.5 text-sm text-white outline-none bg-neutral-950"
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id} className="bg-black">
                      {p.name} ({fmtMoney(p.priceMonthly)}/mes)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">
                    Ciclo
                  </label>
                  <select
                    value={manualPayForm.billingCycle}
                    onChange={(e) => {
                      const cycle =
                        e.target.value === "annual" ? "annual" : "monthly";
                      const found = plans.find(
                        (p) => String(p.id) === manualPayForm.planId
                      );
                      setManualPayForm((f) => ({
                        ...f,
                        billingCycle: cycle,
                        amount: found
                          ? String(
                              cycle === "annual"
                                ? found.priceAnnual
                                : found.priceMonthly
                            )
                          : f.amount,
                      }));
                    }}
                    className="kalu-adm-input w-full rounded-xl px-3 py-2.5 text-sm text-white outline-none bg-neutral-950"
                  >
                    <option value="monthly" className="bg-black">
                      Mensual (30 días)
                    </option>
                    <option value="annual" className="bg-black">
                      Anual (365 días)
                    </option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">
                    Monto (Bs.)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={manualPayForm.amount}
                    onChange={(e) =>
                      setManualPayForm((f) => ({
                        ...f,
                        amount: e.target.value,
                      }))
                    }
                    className="kalu-adm-input w-full rounded-xl px-3 py-2.5 text-sm font-mono text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">
                    Método de pago
                  </label>
                  <select
                    value={manualPayForm.paymentMethod}
                    onChange={(e) =>
                      setManualPayForm((f) => ({
                        ...f,
                        paymentMethod: e.target.value,
                      }))
                    }
                    className="kalu-adm-input w-full rounded-xl px-3 py-2.5 text-sm text-white outline-none bg-neutral-950"
                  >
                    <option value="QR" className="bg-black">
                      QR
                    </option>
                    <option value="Transferencia" className="bg-black">
                      Transferencia
                    </option>
                    <option value="Efectivo" className="bg-black">
                      Efectivo
                    </option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">
                    Nota (opcional)
                  </label>
                  <input
                    type="text"
                    value={manualPayForm.note}
                    onChange={(e) =>
                      setManualPayForm((f) => ({ ...f, note: e.target.value }))
                    }
                    placeholder="Ej: Pago por WhatsApp"
                    className="kalu-adm-input w-full rounded-xl px-3 py-2.5 text-sm text-white outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setManualPayModalOpen(false)}
                className="flex-1 kalu-adm-silver-btn py-3 rounded-xl text-xs font-bold text-white"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingManualPay}
                className="flex-1 kalu-adm-green-btn py-3 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {savingManualPay ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <CheckCircle2 size={14} />
                )}
                Activar Plan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}