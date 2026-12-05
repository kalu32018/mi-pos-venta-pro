"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Barcode,
  Check,
  Clock,
  Cpu,
  Crown,
  Edit3,
  Eye,
  EyeOff,
  Heart,
  Home,
  Layers,
  LineChart,
  Loader2,
  Lock,
  Package,
  Plus,
  Power,
  Receipt,
  RefreshCw,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  TrendingDown,
  Truck,
  Upload,
  Users,
  Utensils,
  X,
  Zap,
} from "lucide-react";
import { BrainModule, BrainSector, compressImageToWebP } from "./adminTypes";

interface PosVentasTabProps {
  authHeaders: () => Record<string, string>;
  onShowToast: (type: "ok" | "error", text: string) => void;
}

interface WirePath {
  key: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  state: "core" | "on" | "off";
  index: number;
}

const MODULE_ICON_MAP: Record<string, React.ElementType> = {
  home: Home,
  store: Store,
  package: Package,
  utensils: Utensils,
  receipt: Receipt,
  line_chart: LineChart,
  trending_down: TrendingDown,
  users: Users,
  settings: Settings,
  crown: Crown,
  sparkles: Sparkles,
  barcode: Barcode,
  clock: Clock,
  heart: Heart,
  layers: Layers,
  truck: Truck,
};

const ICON_PICKER_OPTIONS = [
  { key: "sparkles", label: "General", Icon: Sparkles },
  { key: "barcode", label: "Barras", Icon: Barcode },
  { key: "clock", label: "Vencimientos", Icon: Clock },
  { key: "heart", label: "Salud / Mascotas", Icon: Heart },
  { key: "truck", label: "Delivery", Icon: Truck },
  { key: "layers", label: "Lotes / Extras", Icon: Layers },
  { key: "store", label: "Sucursal", Icon: Store },
  { key: "package", label: "Almacén", Icon: Package },
];

function getModuleIcon(iconKey: string): React.ElementType {
  return MODULE_ICON_MAP[iconKey] || Package;
}

function setsEqual(a: string[], b: string[]): boolean {
  const sa = new Set(a);
  const sb = new Set(b);
  if (sa.size !== sb.size) return false;
  for (const item of sa) {
    if (!sb.has(item)) return false;
  }
  return true;
}

export default function PosVentasTab({
  authHeaders,
  onShowToast,
}: PosVentasTabProps) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [modules, setModules] = useState<BrainModule[]>([]);
  const [sectors, setSectors] = useState<BrainSector[]>([]);

  // "" = Vista 1 (Galería de POS); "<sectorId>" = Vista 2 (Pantalla Completa del Circuito)
  const [selectedSectorId, setSelectedSectorId] = useState<string>("");
  const [draftModules, setDraftModules] = useState<string[]>([]);
  const [savingCircuit, setSavingCircuit] = useState(false);
  const [confirmBackModal, setConfirmBackModal] = useState(false);

  // Modales: Crear/Editar POS, Crear Módulo de Expansión, Eliminar POS
  const [sectorModalOpen, setSectorModalOpen] = useState(false);
  const [editingSectorId, setEditingSectorId] = useState<string | null>(null);
  const [sectorForm, setSectorForm] = useState({
    label: "",
    badge: "Negocio",
    shortDesc: "",
    imageUrl: "",
    highlight1: "",
    highlight2: "",
    highlight3: "",
    isActive: true,
    includeCocina: false,
  });
  const [savingSector, setSavingSector] = useState(false);
  const [sectorModalError, setSectorModalError] = useState<string | null>(null);
  const [sectorToDelete, setSectorToDelete] = useState<BrainSector | null>(
    null
  );

  const [moduleModalOpen, setModuleModalOpen] = useState(false);
  const [moduleForm, setModuleForm] = useState({
    label: "",
    description: "",
    iconKey: "barcode",
  });
  const [savingModule, setSavingModule] = useState(false);
  const [moduleModalError, setModuleModalError] = useState<string | null>(null);

  // Referencias para trazar las curvas SVG de fibra óptica (Raíz -> Módulos)
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const rootPinRef = useRef<HTMLDivElement | null>(null);
  const modInPinRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [wires, setWires] = useState<WirePath[]>([]);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

  const fetchBrain = useCallback(
    async (openSectorId?: string) => {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await fetch(`/api/admin/brain?t=${Date.now()}`, {
          headers: authHeaders(),
        });
        const d = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            d.detail || d.error || "No se pudo cargar el Cerebro."
          );
        }
        const loadedModules: BrainModule[] = Array.isArray(d.modules)
          ? d.modules
          : [];
        const loadedSectors: BrainSector[] = Array.isArray(d.sectors)
          ? d.sectors
          : [];

        setModules(loadedModules);
        setSectors(loadedSectors);

        if (openSectorId) {
          const found = loadedSectors.find((s) => s.id === openSectorId);
          if (found) {
            setSelectedSectorId(found.id);
            setDraftModules([...found.enabledModules]);
          }
        }
      } catch (err) {
        setLoadError(
          err instanceof Error
            ? err.message
            : "Error al conectar con el Cerebro POS."
        );
      } finally {
        setLoading(false);
      }
    },
    [authHeaders]
  );

  useEffect(() => {
    void fetchBrain();
  }, [fetchBrain]);

  const selectedSector = useMemo(
    () => sectors.find((s) => s.id === selectedSectorId) || null,
    [sectors, selectedSectorId]
  );

  const orderedModules = useMemo(() => {
    const core = modules.filter((m) => m.isCore);
    const operative = modules.filter(
      (m) => !m.isCore && m.category !== "expansion"
    );
    const expansion = modules.filter(
      (m) => !m.isCore && m.category === "expansion"
    );
    return [...core, ...operative, ...expansion];
  }, [modules]);

  const hasUnsavedChanges = useMemo(() => {
    if (!selectedSector) return false;
    return !setsEqual(selectedSector.enabledModules, draftModules);
  }, [selectedSector, draftModules]);

  const energizedModulesCount = useMemo(() => {
    const set = new Set(draftModules);
    return modules.filter((m) => m.isCore || set.has(m.id)).length;
  }, [modules, draftModules]);

  // ── Calcular curvas SVG de fibra óptica (Nivel 1: Nodo Raíz -> Módulos) ──
  const computeWires = useCallback(() => {
    if (!selectedSectorId) return;
    const container = canvasRef.current;
    const rootPin = rootPinRef.current;
    if (!container || !rootPin) return;

    const cRect = container.getBoundingClientRect();
    if (cRect.width < 10 || cRect.height < 10) return;

    const rRect = rootPin.getBoundingClientRect();
    const rx = rRect.left - cRect.left + rRect.width / 2;
    const ry = rRect.top - cRect.top + rRect.height / 2;

    const enabledSet = new Set(draftModules);
    const nextWires: WirePath[] = [];

    orderedModules.forEach((mod, idx) => {
      const inPin = modInPinRefs.current[mod.id];
      if (!inPin) return;
      const mRect = inPin.getBoundingClientRect();
      const mx = mRect.left - cRect.left + mRect.width / 2;
      const my = mRect.top - cRect.top + mRect.height / 2;

      const state: "core" | "on" | "off" = mod.isCore
        ? "core"
        : enabledSet.has(mod.id)
        ? "on"
        : "off";

      nextWires.push({
        key: `l1_${mod.id}`,
        x1: rx,
        y1: ry,
        x2: mx,
        y2: my,
        state,
        index: idx,
      });
    });

    setCanvasSize({ width: cRect.width, height: cRect.height });
    setWires(nextWires);
  }, [selectedSectorId, orderedModules, draftModules]);

  useEffect(() => {
    if (!selectedSectorId) return;
    const raf = requestAnimationFrame(() => computeWires());
    const t1 = setTimeout(() => computeWires(), 80);
    const t2 = setTimeout(() => computeWires(), 260);

    const container = canvasRef.current;
    let observer: ResizeObserver | null = null;
    if (container && typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => {
        requestAnimationFrame(() => computeWires());
      });
      observer.observe(container);
    }

    const onResize = () => requestAnimationFrame(() => computeWires());
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      clearTimeout(t2);
      observer?.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [computeWires, selectedSectorId]);

  const handleOpenSectorWorkspace = (sec: BrainSector) => {
    setSelectedSectorId(sec.id);
    setDraftModules([...sec.enabledModules]);
    setConfirmBackModal(false);
  };

  const handleRequestGoBack = () => {
    if (hasUnsavedChanges) {
      setConfirmBackModal(true);
      return;
    }
    setSelectedSectorId("");
  };

  const handleDiscardAndGoBack = () => {
    setConfirmBackModal(false);
    setSelectedSectorId("");
  };

  const handleToggleModule = (mod: BrainModule) => {
    if (mod.isCore) {
      onShowToast(
        "ok",
        `"${mod.label}" es núcleo protegido y siempre permanece conectado.`
      );
      return;
    }
    setDraftModules((prev) =>
      prev.includes(mod.id)
        ? prev.filter((id) => id !== mod.id)
        : [...prev, mod.id]
    );
  };

  const handleSaveCircuit = async () => {
    if (!selectedSector || savingCircuit) return;
    setSavingCircuit(true);
    try {
      const res = await fetch("/api/admin/brain", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          action: "save_circuit",
          sectorId: selectedSector.id,
          enabledModules: draftModules,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok)
        throw new Error(d.error || "No se pudo guardar el circuito.");

      if (Array.isArray(d.modules)) setModules(d.modules);
      if (Array.isArray(d.sectors)) {
        setSectors(d.sectors);
        const updated = d.sectors.find(
          (s: BrainSector) => s.id === selectedSector.id
        );
        if (updated) {
          setDraftModules([...updated.enabledModules]);
        }
      }
      onShowToast("ok", d.message || "Circuito guardado correctamente.");
    } catch (err) {
      onShowToast(
        "error",
        err instanceof Error ? err.message : "Error al guardar el circuito."
      );
    } finally {
      setSavingCircuit(false);
    }
  };

  const openCreateSectorModal = () => {
    setEditingSectorId(null);
    setSectorModalError(null);
    setSectorForm({
      label: "",
      badge: "Comercio",
      shortDesc: "",
      imageUrl: "",
      highlight1: "Ventas rápidas",
      highlight2: "Inventario",
      highlight3: "Caja diaria",
      isActive: true,
      includeCocina: false,
    });
    setSectorModalOpen(true);
  };

  const openEditSectorModal = (sec: BrainSector) => {
    setEditingSectorId(sec.id);
    setSectorModalError(null);
    setSectorForm({
      label: sec.label,
      badge: sec.badge || "Negocio",
      shortDesc: sec.shortDesc || "",
      imageUrl: sec.imageUrl || "",
      highlight1: sec.highlights[0] || "",
      highlight2: sec.highlights[1] || "",
      highlight3: sec.highlights[2] || "",
      isActive: sec.isActive,
      includeCocina: sec.enabledModules.includes("cocina"),
    });
    setSectorModalOpen(true);
  };

  const handleUploadSectorImage = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSectorModalError(null);
    try {
      const webp = await compressImageToWebP(file, 720);
      setSectorForm((prev) => ({ ...prev, imageUrl: webp }));
    } catch (err) {
      setSectorModalError(
        err instanceof Error ? err.message : "No se pudo procesar la foto."
      );
    } finally {
      e.target.value = "";
    }
  };

  const handleSaveSector = async (e: React.FormEvent) => {
    e.preventDefault();
    setSectorModalError(null);
    if (!sectorForm.label.trim() || sectorForm.label.trim().length < 2) {
      setSectorModalError("Escribe el nombre del nuevo POS.");
      return;
    }

    setSavingSector(true);
    try {
      const highlights = [
        sectorForm.highlight1,
        sectorForm.highlight2,
        sectorForm.highlight3,
      ]
        .map((x) => x.trim())
        .filter(Boolean);

      const initialModules = [
        "inicio",
        "ventas",
        "inventario",
        ...(sectorForm.includeCocina ? ["cocina"] : []),
        "recibos",
        "finanzas",
        "compras",
        "equipo",
        "ajustes",
        "planes",
      ];

      const res = await fetch("/api/admin/brain", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          action: "save_sector",
          id: editingSectorId || "",
          label: sectorForm.label.trim(),
          badge: sectorForm.badge.trim() || "Negocio",
          shortDesc: sectorForm.shortDesc.trim(),
          imageUrl: sectorForm.imageUrl.trim(),
          highlights,
          isActive: sectorForm.isActive,
          enabledModules: initialModules,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "No se pudo guardar el POS.");

      if (Array.isArray(d.modules)) setModules(d.modules);
      if (Array.isArray(d.sectors)) {
        setSectors(d.sectors);
        if (d.sectorId) {
          const found = d.sectors.find((s: BrainSector) => s.id === d.sectorId);
          if (found) {
            setSelectedSectorId(found.id);
            setDraftModules([...found.enabledModules]);
          }
        }
      }
      onShowToast("ok", d.message || "POS guardado correctamente.");
      setSectorModalOpen(false);
    } catch (err) {
      setSectorModalError(
        err instanceof Error ? err.message : "Error al guardar el POS."
      );
    } finally {
      setSavingSector(false);
    }
  };

  const handleToggleSectorActive = async (sec: BrainSector) => {
    try {
      const res = await fetch("/api/admin/brain", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          action: "toggle_sector",
          sectorId: sec.id,
          isActive: !sec.isActive,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "No se pudo cambiar estado.");
      if (Array.isArray(d.sectors)) setSectors(d.sectors);
      onShowToast("ok", d.message || "Estado actualizado.");
    } catch (err) {
      onShowToast(
        "error",
        err instanceof Error ? err.message : "Error al actualizar visibilidad."
      );
    }
  };

  const handleConfirmDeleteSector = async () => {
    if (!sectorToDelete) return;
    try {
      const res = await fetch("/api/admin/brain", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          action: "delete_sector",
          sectorId: sectorToDelete.id,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "No se pudo eliminar.");

      if (Array.isArray(d.sectors)) {
        setSectors(d.sectors);
      }
      if (selectedSectorId === sectorToDelete.id) {
        setSelectedSectorId("");
      }
      onShowToast("ok", d.message || "POS eliminado.");
      setSectorToDelete(null);
    } catch (err) {
      onShowToast(
        "error",
        err instanceof Error ? err.message : "Error al eliminar el POS."
      );
    }
  };

  const handleCreateModule = async (e: React.FormEvent) => {
    e.preventDefault();
    setModuleModalError(null);
    if (!moduleForm.label.trim() || moduleForm.label.trim().length < 2) {
      setModuleModalError("Escribe un nombre válido para el módulo.");
      return;
    }

    setSavingModule(true);
    try {
      const res = await fetch("/api/admin/brain", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          action: "save_module",
          label: moduleForm.label.trim(),
          description: moduleForm.description.trim(),
          iconKey: moduleForm.iconKey,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "No se pudo crear el módulo.");

      if (Array.isArray(d.modules)) setModules(d.modules);
      if (Array.isArray(d.sectors)) setSectors(d.sectors);
      onShowToast("ok", d.message || "Módulo registrado en el Cerebro.");
      setModuleForm({ label: "", description: "", iconKey: "barcode" });
      setModuleModalOpen(false);
    } catch (err) {
      setModuleModalError(
        err instanceof Error ? err.message : "Error al registrar el módulo."
      );
    } finally {
      setSavingModule(false);
    }
  };

  const handleDeleteExpansionModule = async (
    e: React.MouseEvent,
    mod: BrainModule
  ) => {
    e.stopPropagation();
    try {
      const res = await fetch("/api/admin/brain", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          action: "delete_module",
          moduleId: mod.id,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "No se pudo eliminar el módulo.");
      if (Array.isArray(d.modules)) setModules(d.modules);
      if (Array.isArray(d.sectors)) setSectors(d.sectors);
      setDraftModules((prev) => prev.filter((id) => id !== mod.id));
      onShowToast("ok", d.message || "Módulo de expansión eliminado.");
    } catch (err) {
      onShowToast(
        "error",
        err instanceof Error ? err.message : "Error al eliminar el módulo."
      );
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3">
        <Loader2 size={32} className="animate-spin text-emerald-400" />
        <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
          Cargando Cerebro POS de Ventas…
        </p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="kalu-adm-card rounded-3xl p-8 text-center max-w-lg mx-auto space-y-4">
        <AlertTriangle size={34} className="mx-auto text-red-300" />
        <p className="text-sm font-bold text-white">{loadError}</p>
        <button
          type="button"
          onClick={() => void fetchBrain()}
          className="kalu-adm-silver-btn px-4 py-2.5 rounded-xl text-xs font-bold text-white inline-flex items-center gap-2"
        >
          <RefreshCw size={14} /> Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* ═══════════════════════════════════════════════════════════════════════
          VISTA 1: GALERÍA DE RUBROS POS
         ═══════════════════════════════════════════════════════════════════════ */}
      {!selectedSector ? (
        <div className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/15 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
                  <Cpu size={26} className="text-emerald-400 shrink-0" />
                  <span>POS de Ventas · El Cerebro</span>
                </h1>
                <span className="rounded-full border border-emerald-400/45 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                  {sectors.length} rubros · {modules.length} módulos
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Selecciona cualquier rubro para abrir su circuito de fibra
                óptica en pantalla completa y encender o apagar sus módulos.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setModuleModalError(null);
                  setModuleModalOpen(true);
                }}
                className="kalu-adm-silver-btn px-3.5 py-2.5 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5"
              >
                <Plus size={14} className="text-cyan-300" />
                <span>Nuevo Módulo</span>
              </button>

              <button
                type="button"
                onClick={openCreateSectorModal}
                style={{
                  background:
                    "linear-gradient(180deg, #16a34a 0%, #15803d 100%)",
                  borderColor: "#4ade80",
                }}
                className="px-4 py-2.5 rounded-xl border text-xs font-bold text-white inline-flex items-center gap-1.5 transition hover:brightness-110"
              >
                <Plus size={15} />
                <span>Nuevo POS</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {sectors.map((sec) => {
              const activeMods = sec.enabledModules.length;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => handleOpenSectorWorkspace(sec)}
                  className={`group relative rounded-3xl overflow-hidden border border-white/15 hover:border-emerald-400/75 bg-[#0a0d0f] text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_38px_rgba(16,185,129,0.2)] flex flex-col ${
                    !sec.isActive ? "opacity-65" : ""
                  }`}
                >
                  <div
                    className={`relative h-36 w-full overflow-hidden bg-gradient-to-br ${sec.gradientFallback}`}
                  >
                    {sec.imageUrl ? (
                      <img
                        src={sec.imageUrl}
                        alt={sec.label}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center opacity-25">
                        <Store size={38} className="text-white" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0a0d0f] via-[#0a0d0f]/40 to-black/25" />

                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="rounded-full border border-white/20 bg-black/60 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                        {sec.badge}
                      </span>
                      {!sec.isActive && (
                        <span className="rounded-full border border-red-400/50 bg-red-950/80 px-2 py-0.5 text-[9px] font-bold uppercase text-red-200">
                          Oculto
                        </span>
                      )}
                    </div>

                    <div className="absolute bottom-2.5 left-4 right-4 flex items-end justify-between gap-2">
                      <h2 className="text-lg font-black text-white tracking-tight drop-shadow truncate">
                        {sec.label}
                      </h2>
                      <span className="h-7 w-7 rounded-full border border-emerald-400/50 bg-emerald-500/20 text-emerald-200 flex items-center justify-center shrink-0 group-hover:bg-emerald-500 group-hover:text-black transition">
                        <ArrowRight size={14} />
                      </span>
                    </div>
                  </div>

                  <div className="p-4 pt-3 flex-1 flex flex-col justify-between gap-3">
                    <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                      {sec.shortDesc ||
                        "Abre el circuito para conectar o desconectar módulos."}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/10 text-[11px]">
                      <span className="inline-flex items-center gap-1.5 font-mono font-bold text-emerald-300">
                        <Zap size={12} />
                        {activeMods}/{modules.length} módulos activos
                      </span>
                      <span className="text-[10px] font-semibold text-slate-400 group-hover:text-white transition">
                        Abrir →
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* ═══════════════════════════════════════════════════════════════════════
           VISTA 2: PANTALLA COMPLETA DEL CIRCUITO DE FIBRA ÓPTICA (SOLO NIVEL 1)
           ═══════════════════════════════════════════════════════════════════════ */
        <div className="space-y-4">
          {/* BARRA SUPERIOR DE CONTROL CON BOTÓN ATRÁS */}
          <div className="rounded-2xl border border-white/15 bg-[#0a0d10]/95 backdrop-blur-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={handleRequestGoBack}
                className="kalu-adm-silver-btn px-3.5 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5 shrink-0"
              >
                <ArrowLeft size={15} />
                <span>Atrás</span>
              </button>

              <div className="h-6 w-px bg-white/15 hidden sm:block" />

              <div className="flex items-center gap-2.5 min-w-0">
                {selectedSector.imageUrl ? (
                  <img
                    src={selectedSector.imageUrl}
                    alt={selectedSector.label}
                    className="h-9 w-9 rounded-xl object-cover border border-emerald-400/50 shrink-0"
                  />
                ) : (
                  <div className="h-9 w-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0">
                    <Store size={16} className="text-emerald-300" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="text-base sm:text-lg font-black text-white truncate">
                      {selectedSector.label}
                    </h1>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase border shrink-0 ${
                        selectedSector.isActive
                          ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-200"
                          : "border-red-400/45 bg-red-500/15 text-red-200"
                      }`}
                    >
                      {selectedSector.isActive ? "Visible" : "Oculto"}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">
                    Circuito de fibra óptica · {energizedModulesCount} de{" "}
                    {modules.length} módulos energizados
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openEditSectorModal(selectedSector)}
                className="kalu-adm-silver-btn px-3 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5"
              >
                <Edit3 size={13} />
                <span className="hidden sm:inline">Editar</span>
              </button>

              <button
                type="button"
                onClick={() => void handleToggleSectorActive(selectedSector)}
                className="kalu-adm-silver-btn px-3 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5"
                title={
                  selectedSector.isActive ? "Ocultar rubro" : "Mostrar rubro"
                }
              >
                {selectedSector.isActive ? (
                  <EyeOff size={13} />
                ) : (
                  <Eye size={13} />
                )}
                <span className="hidden sm:inline">
                  {selectedSector.isActive ? "Ocultar" : "Mostrar"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setModuleModalError(null);
                  setModuleModalOpen(true);
                }}
                className="kalu-adm-silver-btn px-3 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5"
              >
                <Plus size={13} className="text-cyan-300" />
                <span className="hidden sm:inline">Nuevo Módulo</span>
              </button>

              <button
                type="button"
                onClick={() => setSectorToDelete(selectedSector)}
                className="kalu-adm-red-btn p-2 rounded-xl text-white"
                title="Eliminar POS"
              >
                <Trash2 size={14} />
              </button>

              {hasUnsavedChanges && (
                <button
                  type="button"
                  onClick={() =>
                    setDraftModules([...selectedSector.enabledModules])
                  }
                  className="kalu-adm-silver-btn px-3 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1"
                  title="Descartar cambios"
                >
                  <RotateCcw size={13} />
                </button>
              )}

              <button
                type="button"
                disabled={savingCircuit || !hasUnsavedChanges}
                onClick={() => void handleSaveCircuit()}
                style={
                  hasUnsavedChanges
                    ? {
                        background:
                          "linear-gradient(180deg, #16a34a 0%, #15803d 100%)",
                        borderColor: "#4ade80",
                      }
                    : undefined
                }
                className={`px-4 py-2 rounded-xl border text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 transition ${
                  hasUnsavedChanges
                    ? "text-white hover:brightness-110 shadow-[0_0_20px_rgba(22,163,74,0.35)]"
                    : "border-white/15 bg-white/[0.04] text-slate-400 cursor-default"
                }`}
              >
                {savingCircuit ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : hasUnsavedChanges ? (
                  <Save size={14} />
                ) : (
                  <ShieldCheck size={14} className="text-emerald-400" />
                )}
                <span>
                  {savingCircuit
                    ? "Guardando…"
                    : hasUnsavedChanges
                    ? "Guardar Circuito"
                    : "Sincronizado"}
                </span>
              </button>
            </div>
          </div>

          {/* LEYENDA RÁPIDA DE FIBRA ÓPTICA */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-400">
            <p>
              Toca cualquier módulo a la derecha para encender o cortar su línea
              de corriente (<strong className="text-emerald-300">ON</strong> /{" "}
              <strong className="text-slate-300">OFF</strong>) y luego presiona{" "}
              <strong className="text-white">Guardar Circuito</strong>.
            </p>
            <div className="flex items-center gap-4 shrink-0 font-semibold">
              <span className="inline-flex items-center gap-1.5 text-emerald-200">
                <span className="h-2 w-4 rounded-full bg-emerald-400 shadow-[0_0_8px_#4ade80]" />
                Fibra ON
              </span>
              <span className="inline-flex items-center gap-1.5 text-cyan-200">
                <span className="h-2 w-4 rounded-full bg-cyan-300 shadow-[0_0_8px_#67e8f9]" />
                Núcleo fijo
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <span className="h-2 w-4 rounded-full bg-slate-600" />
                Apagado
              </span>
            </div>
          </div>

          {/* ═══════════════ LIENZO FULL-SCREEN CENTRADO (2 COLUMNAS AMPLIAS) ═══════════════ */}
          <div
            ref={canvasRef}
            className="relative rounded-3xl border border-white/15 bg-[#050709] p-4 sm:p-6 lg:p-10 overflow-hidden min-h-[calc(100vh-14rem)] flex items-center"
            style={{
              backgroundImage:
                "radial-gradient(rgba(148,163,184,0.11) 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
          >
            {/* CAPA SVG: CURVAS SUAVES DE FIBRA ÓPTICA + PULSOS LUMINOSOS VIAJEROS */}
            {canvasSize.width > 0 && canvasSize.height > 0 && (
              <svg
                className="hidden lg:block pointer-events-none absolute inset-0 z-10"
                width={canvasSize.width}
                height={canvasSize.height}
                viewBox={`0 0 ${canvasSize.width} ${canvasSize.height}`}
              >
                <defs>
                  <filter
                    id="kalu-fiber-glow-green"
                    x="-30%"
                    y="-30%"
                    width="160%"
                    height="160%"
                  >
                    <feGaussianBlur stdDeviation="3.6" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                  <filter
                    id="kalu-fiber-glow-cyan"
                    x="-30%"
                    y="-30%"
                    width="160%"
                    height="160%"
                  >
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                  <filter
                    id="kalu-photon-glow"
                    x="-80%"
                    y="-80%"
                    width="260%"
                    height="260%"
                  >
                    <feGaussianBlur stdDeviation="2.6" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {wires.map((w) => {
                  const dx = Math.max(60, (w.x2 - w.x1) * 0.55);
                  const d = `M ${w.x1} ${w.y1} C ${w.x1 + dx} ${w.y1}, ${
                    w.x2 - dx
                  } ${w.y2}, ${w.x2} ${w.y2}`;

                  const safePathId = `kalu_path_${w.key.replace(
                    /[^a-zA-Z0-9_-]/g,
                    "_"
                  )}`;
                  const isOn = w.state === "on";
                  const isCore = w.state === "core";
                  const isActive = isOn || isCore;

                  const baseStroke = isCore
                    ? "#22d3ee"
                    : isOn
                    ? "#22c55e"
                    : "rgba(148, 163, 184, 0.2)";

                  const glowStroke = isCore
                    ? "rgba(34, 211, 238, 0.36)"
                    : "rgba(16, 185, 129, 0.38)";

                  const pulseStroke = isCore ? "#cffafe" : "#bbf7d0";
                  const photonColor = isCore ? "#a5f3fc" : "#6ee7b7";
                  const photonCore = "#ffffff";

                  const durSec = 2.15 + (w.index % 4) * 0.22;
                  const beginOffset = `${((w.index * 0.28) % 1.5).toFixed(2)}s`;
                  const beginOffset2 = `${(
                    ((w.index * 0.28) % 1.5) +
                    durSec / 2
                  ).toFixed(2)}s`;

                  return (
                    <g key={w.key}>
                      <path id={safePathId} d={d} fill="none" stroke="none" />

                      {/* Halo ambiental con apagado gradual */}
                      <path
                        d={d}
                        fill="none"
                        stroke={glowStroke}
                        strokeWidth={7.5}
                        strokeLinecap="round"
                        filter={
                          isCore
                            ? "url(#kalu-fiber-glow-cyan)"
                            : "url(#kalu-fiber-glow-green)"
                        }
                        style={{
                          opacity: isActive ? 0.85 : 0,
                          transition:
                            "opacity 650ms cubic-bezier(0.4, 0, 0.2, 1), stroke 650ms ease",
                        }}
                      />

                      {/* Conducto principal */}
                      <path
                        d={d}
                        fill="none"
                        stroke={baseStroke}
                        strokeWidth={isActive ? 2.4 : 1.5}
                        strokeLinecap="round"
                        style={{
                          transition:
                            "stroke 650ms cubic-bezier(0.4, 0, 0.2, 1), stroke-width 650ms ease",
                        }}
                      />

                      {/* Flujo continuo de corriente */}
                      <path
                        d={d}
                        fill="none"
                        stroke={pulseStroke}
                        strokeWidth={1.5}
                        strokeLinecap="round"
                        strokeDasharray="16 32"
                        className="kalu-fiber-pulse"
                        style={{
                          opacity: isActive ? 0.85 : 0,
                          transition:
                            "opacity 650ms cubic-bezier(0.4, 0, 0.2, 1)",
                        }}
                      />

                      {/* Fotones viajeros siguiendo la curva exacta */}
                      <g
                        style={{
                          opacity: isActive ? 1 : 0,
                          transition:
                            "opacity 650ms cubic-bezier(0.4, 0, 0.2, 1)",
                        }}
                      >
                        <circle
                          r={3.8}
                          fill={photonColor}
                          filter="url(#kalu-photon-glow)"
                        >
                          <animateMotion
                            dur={`${durSec.toFixed(2)}s`}
                            begin={beginOffset}
                            repeatCount="indefinite"
                          >
                            <mpath href={`#${safePathId}`} />
                          </animateMotion>
                        </circle>
                        <circle r={1.6} fill={photonCore}>
                          <animateMotion
                            dur={`${durSec.toFixed(2)}s`}
                            begin={beginOffset}
                            repeatCount="indefinite"
                          >
                            <mpath href={`#${safePathId}`} />
                          </animateMotion>
                        </circle>

                        <circle
                          r={2.9}
                          fill={photonColor}
                          filter="url(#kalu-photon-glow)"
                        >
                          <animateMotion
                            dur={`${durSec.toFixed(2)}s`}
                            begin={beginOffset2}
                            repeatCount="indefinite"
                          >
                            <mpath href={`#${safePathId}`} />
                          </animateMotion>
                        </circle>
                        <circle r={1.2} fill={photonCore}>
                          <animateMotion
                            dur={`${durSec.toFixed(2)}s`}
                            begin={beginOffset2}
                            repeatCount="indefinite"
                          >
                            <mpath href={`#${safePathId}`} />
                          </animateMotion>
                        </circle>
                      </g>
                    </g>
                  );
                })}
              </svg>
            )}

            {/* ESTRUCTURA DE 2 COLUMNAS CENTRADAS: RAÍZ (IZQ) -> FIBRA ÓPTICA -> MÓDULOS (DER) */}
            <div className="relative z-20 w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              {/* ── COLUMNA IZQUIERDA: NODO RAÍZ CENTRADO ── */}
              <div className="lg:col-span-4 flex flex-col justify-center">
                <div className="relative rounded-3xl border border-emerald-400/55 bg-[#0a0f0d]/95 shadow-[0_14px_44px_rgba(0,0,0,0.85),0_0_32px_rgba(16,185,129,0.14)]">
                  <div
                    className={`relative h-44 w-full rounded-t-3xl overflow-hidden bg-gradient-to-br ${selectedSector.gradientFallback}`}
                  >
                    {selectedSector.imageUrl && (
                      <img
                        src={selectedSector.imageUrl}
                        alt={selectedSector.label}
                        className="h-full w-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0a0f0d] via-[#0a0f0d]/45 to-black/25" />

                    <span className="absolute top-3 left-3 rounded-full border border-emerald-300/60 bg-black/70 backdrop-blur-md px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-200">
                      Nodo Raíz
                    </span>

                    <div className="absolute bottom-3 left-4 right-4">
                      <h2 className="text-xl font-black text-white tracking-tight drop-shadow truncate">
                        {selectedSector.label}
                      </h2>
                      <p className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider">
                        {selectedSector.badge}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 space-y-3.5">
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {selectedSector.shortDesc ||
                        "Conecta o desconecta los módulos que operarán en este tipo de negocio."}
                    </p>

                    <div className="rounded-2xl border border-white/12 bg-black/55 p-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Módulos energizados
                        </p>
                        <p className="text-xl font-black font-mono text-emerald-300 mt-0.5">
                          {energizedModulesCount}{" "}
                          <span className="text-xs font-normal text-slate-400">
                            / {modules.length}
                          </span>
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase border ${
                          selectedSector.isActive
                            ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-200"
                            : "border-red-400/45 bg-red-500/15 text-red-200"
                        }`}
                      >
                        {selectedSector.isActive ? "Visible" : "Oculto"}
                      </span>
                    </div>
                  </div>

                  {/* PIN DE SALIDA DEL NODO RAÍZ (CENTRO DERECHO) */}
                  <div
                    ref={rootPinRef}
                    className="hidden lg:flex absolute -right-3.5 top-1/2 -translate-y-1/2 z-30 h-7 w-7 rounded-full border-2 border-emerald-300 bg-[#052e16] items-center justify-center kalu-pin-glow-green"
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-200" />
                  </div>
                </div>
              </div>

              {/* ── COLUMNA DERECHA: MÓDULOS DEL SISTEMA (NIVEL 1) ── */}
              <div className="lg:col-span-8 lg:pl-20 xl:pl-28 relative">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-1.5">
                  <Cpu size={12} className="text-emerald-400" />
                  Módulos del Sistema
                </p>

                {/* Troncal vertical móvil */}
                <div className="lg:hidden absolute left-3 top-9 bottom-4 w-0.5 bg-gradient-to-b from-cyan-400/70 via-emerald-500/60 to-slate-700" />

                <div className="space-y-2.5">
                  {orderedModules.map((mod) => {
                    const Icon = getModuleIcon(mod.iconKey);
                    const isConnected =
                      mod.isCore || draftModules.includes(mod.id);
                    const isExpansion = mod.category === "expansion";

                    return (
                      <div
                        key={mod.id}
                        className="relative pl-7 lg:pl-0 flex items-center"
                      >
                        {/* Derivación móvil */}
                        <div
                          className="lg:hidden absolute left-3 top-1/2 w-4 h-0.5 transition-colors duration-500"
                          style={{
                            backgroundColor: mod.isCore
                              ? "#22d3ee"
                              : isConnected
                              ? "#34d399"
                              : "#334155",
                          }}
                        />

                        {/* PIN DE ENTRADA IZQUIERDO */}
                        <div
                          ref={(el) => {
                            modInPinRefs.current[mod.id] = el;
                          }}
                          className={`hidden lg:flex absolute -left-2.5 top-1/2 -translate-y-1/2 z-30 h-5 w-5 rounded-full border-2 items-center justify-center transition-all duration-500 ${
                            mod.isCore
                              ? "border-cyan-300 bg-[#083344] kalu-pin-glow-cyan"
                              : isConnected
                              ? "border-emerald-300 bg-[#052e16] kalu-pin-glow-green"
                              : "border-slate-600 bg-[#111418] shadow-none"
                          }`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full transition-colors duration-500 ${
                              mod.isCore
                                ? "bg-cyan-200"
                                : isConnected
                                ? "bg-emerald-200"
                                : "bg-slate-600"
                            }`}
                          />
                        </div>

                        {/* TARJETA DEL MÓDULO (CLIC DIRECTO PARA ON / OFF) */}
                        <button
                          type="button"
                          onClick={() => handleToggleModule(mod)}
                          className={`w-full rounded-2xl border px-4 py-3 text-left flex items-center justify-between gap-3 transition-all duration-500 ${
                            mod.isCore
                              ? "border-cyan-400/35 bg-gradient-to-r from-cyan-500/12 via-white/[0.04] to-transparent cursor-default"
                              : isConnected
                              ? "border-emerald-400/55 bg-gradient-to-r from-emerald-600/18 via-white/[0.05] to-transparent hover:border-emerald-300 shadow-[0_4px_20px_rgba(16,185,129,0.12)]"
                              : "border-white/10 bg-white/[0.02] hover:border-white/30 opacity-60 hover:opacity-85"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors duration-500 ${
                                mod.isCore
                                  ? "border-cyan-400/45 bg-cyan-500/15 text-cyan-200"
                                  : isConnected
                                  ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                                  : "border-white/12 bg-white/[0.04] text-slate-500"
                              }`}
                            >
                              <Icon size={18} />
                            </div>

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`text-sm font-bold truncate transition-colors duration-500 ${
                                    isConnected
                                      ? "text-white"
                                      : "text-slate-400"
                                  }`}
                                >
                                  {mod.label}
                                </span>
                                {mod.isCore && (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/45 bg-cyan-500/15 px-2 py-0.5 text-[9px] font-bold uppercase text-cyan-200">
                                    <Lock size={9} /> Núcleo fijo
                                  </span>
                                )}
                                {isExpansion && (
                                  <span className="rounded-full border border-indigo-400/45 bg-indigo-500/15 px-2 py-0.5 text-[9px] font-bold uppercase text-indigo-200">
                                    Expansión
                                  </span>
                                )}
                                {!mod.isImplemented && (
                                  <span className="rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[9px] font-bold uppercase text-slate-300">
                                    En construcción
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-400 truncate mt-0.5">
                                {mod.description || "Módulo enchufable del POS"}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {isExpansion && (
                              <span
                                role="button"
                                tabIndex={0}
                                onClick={(e) =>
                                  void handleDeleteExpansionModule(e, mod)
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    void handleDeleteExpansionModule(
                                      e as any,
                                      mod
                                    );
                                  }
                                }}
                                title="Eliminar módulo de expansión"
                                className="p-1.5 rounded-lg border border-red-400/35 bg-red-500/15 text-red-200 hover:bg-red-500/30 transition"
                              >
                                <Trash2 size={13} />
                              </span>
                            )}

                            {mod.isCore ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/45 bg-cyan-500/15 px-2.5 py-1 text-[10px] font-bold uppercase text-cyan-100">
                                <Lock size={10} /> Fijo
                              </span>
                            ) : (
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-extrabold uppercase transition-all duration-500 ${
                                  isConnected
                                    ? "border-emerald-400/70 bg-emerald-600/35 text-white shadow-[0_0_12px_rgba(16,185,129,0.3)]"
                                    : "border-white/15 bg-black/60 text-slate-400"
                                }`}
                              >
                                <Power size={10} />
                                <span>{isConnected ? "ON" : "OFF"}</span>
                              </span>
                            )}
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CONFIRMAR SALIDA SI HAY CAMBIOS SIN GUARDAR */}
      {confirmBackModal && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setConfirmBackModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="kalu-adm-modal w-full max-w-sm rounded-3xl p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-white">
              Tienes cambios sin guardar
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              ¿Deseas guardar las conexiones de fibra óptica de{" "}
              <strong className="text-white">{selectedSector?.label}</strong>{" "}
              antes de volver?
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={savingCircuit}
                onClick={async () => {
                  await handleSaveCircuit();
                  setConfirmBackModal(false);
                  setSelectedSectorId("");
                }}
                style={{
                  background:
                    "linear-gradient(180deg, #16a34a 0%, #15803d 100%)",
                  borderColor: "#4ade80",
                }}
                className="w-full py-2.5 rounded-xl border text-xs font-bold text-white"
              >
                Guardar y volver
              </button>
              <button
                type="button"
                onClick={handleDiscardAndGoBack}
                className="w-full kalu-adm-silver-btn py-2.5 rounded-xl text-xs font-bold text-white"
              >
                Salir sin guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════ MODAL: CREAR / EDITAR POS DE VENTAS ═══════════════ */}
      {sectorModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setSectorModalOpen(false)}
        >
          <form
            onSubmit={handleSaveSector}
            onClick={(e) => e.stopPropagation()}
            className="kalu-adm-modal w-full max-w-xl rounded-3xl p-5 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto custom-scrollbar"
          >
            <div className="flex items-center justify-between border-b border-white/12 pb-3">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {editingSectorId
                    ? "Editar POS de Ventas"
                    : "Crear Nuevo POS de Ventas"}
                </h3>
                <p className="text-xs text-slate-400">
                  Aparecerá automáticamente en el selector de rubros de los
                  clientes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSectorModalOpen(false)}
                className="kalu-adm-silver-btn p-1.5 rounded-lg text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">
                    Nombre del rubro
                  </label>
                  <input
                    type="text"
                    required
                    value={sectorForm.label}
                    onChange={(e) =>
                      setSectorForm((p) => ({ ...p, label: e.target.value }))
                    }
                    placeholder="Ej: Licorería, Ferretería, Panadería"
                    className="kalu-adm-input w-full rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">
                    Etiqueta categoría
                  </label>
                  <input
                    type="text"
                    value={sectorForm.badge}
                    onChange={(e) =>
                      setSectorForm((p) => ({ ...p, badge: e.target.value }))
                    }
                    placeholder="Ej: Bebidas, Comercio, Salud"
                    className="kalu-adm-input w-full rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">
                  Descripción corta
                </label>
                <input
                  type="text"
                  value={sectorForm.shortDesc}
                  onChange={(e) =>
                    setSectorForm((p) => ({ ...p, shortDesc: e.target.value }))
                  }
                  placeholder="Ej: Control de cajas, botellas, turnos nocturnos y stock diario."
                  className="kalu-adm-input w-full rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>

              <div className="rounded-2xl border border-white/15 bg-black/45 p-3.5 space-y-3">
                <label className="text-[11px] font-bold uppercase text-slate-300 block">
                  Fotografía del negocio (Subir foto o pegar URL)
                </label>
                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <div className="h-20 w-28 rounded-xl border border-white/20 bg-black overflow-hidden flex items-center justify-center shrink-0">
                    {sectorForm.imageUrl ? (
                      <img
                        src={sectorForm.imageUrl}
                        alt="Vista previa"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Store size={24} className="text-slate-500" />
                    )}
                  </div>

                  <div className="flex-1 w-full space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <label className="kalu-adm-silver-btn cursor-pointer inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-white">
                        <Upload size={13} />
                        <span>Subir foto</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleUploadSectorImage}
                          className="hidden"
                        />
                      </label>
                      {sectorForm.imageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setSectorForm((p) => ({ ...p, imageUrl: "" }))
                          }
                          className="kalu-adm-red-btn rounded-xl px-3 py-2 text-xs font-bold text-white"
                        >
                          Quitar
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={sectorForm.imageUrl}
                      onChange={(e) =>
                        setSectorForm((p) => ({
                          ...p,
                          imageUrl: e.target.value,
                        }))
                      }
                      placeholder="O pega un enlace https://..."
                      className="kalu-adm-input w-full rounded-xl px-3 py-2 text-xs text-white outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={sectorForm.highlight1}
                  onChange={(e) =>
                    setSectorForm((p) => ({ ...p, highlight1: e.target.value }))
                  }
                  placeholder="Etiqueta 1"
                  className="kalu-adm-input rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
                <input
                  type="text"
                  value={sectorForm.highlight2}
                  onChange={(e) =>
                    setSectorForm((p) => ({ ...p, highlight2: e.target.value }))
                  }
                  placeholder="Etiqueta 2"
                  className="kalu-adm-input rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
                <input
                  type="text"
                  value={sectorForm.highlight3}
                  onChange={(e) =>
                    setSectorForm((p) => ({ ...p, highlight3: e.target.value }))
                  }
                  placeholder="Etiqueta 3"
                  className="kalu-adm-input rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                {!editingSectorId && (
                  <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sectorForm.includeCocina}
                      onChange={(e) =>
                        setSectorForm((p) => ({
                          ...p,
                          includeCocina: e.target.checked,
                        }))
                      }
                      className="accent-emerald-500 h-4 w-4"
                    />
                    Conectar módulo Cocina de inicio
                  </label>
                )}

                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sectorForm.isActive}
                    onChange={(e) =>
                      setSectorForm((p) => ({
                        ...p,
                        isActive: e.target.checked,
                      }))
                    }
                    className="accent-emerald-500 h-4 w-4"
                  />
                  Visible para nuevos usuarios
                </label>
              </div>
            </div>

            {sectorModalError && (
              <div className="rounded-xl border border-red-400/50 bg-red-500/15 px-3.5 py-2.5 text-xs font-semibold text-red-200">
                {sectorModalError}
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSectorModalOpen(false)}
                className="flex-1 kalu-adm-silver-btn py-3 rounded-xl text-xs font-bold text-white"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingSector}
                style={{
                  background:
                    "linear-gradient(180deg, #16a34a 0%, #15803d 100%)",
                  borderColor: "#4ade80",
                }}
                className="flex-1 py-3 rounded-xl border text-xs font-extrabold uppercase tracking-wider text-white flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {savingSector ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Save size={14} />
                )}
                {editingSectorId ? "Guardar Cambios" : "Crear POS"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ═══════════════ MODAL: REGISTRAR NUEVO MÓDULO DE EXPANSIÓN ═══════════════ */}
      {moduleModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setModuleModalOpen(false)}
        >
          <form
            onSubmit={handleCreateModule}
            onClick={(e) => e.stopPropagation()}
            className="kalu-adm-modal w-full max-w-md rounded-3xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-white/12 pb-3">
              <div>
                <h3 className="text-base font-bold text-white">
                  Registrar Nuevo Módulo
                </h3>
                <p className="text-xs text-slate-400">
                  Aparecerá disponible como nueva rama en todos los POS.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModuleModalOpen(false)}
                className="kalu-adm-silver-btn p-1.5 rounded-lg text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">
                  Nombre del módulo
                </label>
                <input
                  type="text"
                  required
                  value={moduleForm.label}
                  onChange={(e) =>
                    setModuleForm((p) => ({ ...p, label: e.target.value }))
                  }
                  placeholder="Ej: Lector de Barras, Lotes y Vencimientos"
                  className="kalu-adm-input w-full rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">
                  Descripción
                </label>
                <input
                  type="text"
                  value={moduleForm.description}
                  onChange={(e) =>
                    setModuleForm((p) => ({
                      ...p,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Ej: Control de fechas de caducidad para farmacias."
                  className="kalu-adm-input w-full rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1.5">
                  Ícono del módulo
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {ICON_PICKER_OPTIONS.map((opt) => {
                    const Icon = opt.Icon;
                    const active = moduleForm.iconKey === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() =>
                          setModuleForm((p) => ({ ...p, iconKey: opt.key }))
                        }
                        className={`rounded-xl border p-2 flex flex-col items-center gap-1 transition ${
                          active
                            ? "border-emerald-400 bg-emerald-600/25 text-white"
                            : "border-white/15 bg-black/50 text-slate-400 hover:text-white"
                        }`}
                      >
                        <Icon size={16} />
                        <span className="text-[9px] font-bold truncate max-w-full">
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {moduleModalError && (
              <div className="rounded-xl border border-red-400/50 bg-red-500/15 px-3.5 py-2.5 text-xs font-semibold text-red-200">
                {moduleModalError}
              </div>
            )}

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setModuleModalOpen(false)}
                className="flex-1 kalu-adm-silver-btn py-2.5 rounded-xl text-xs font-bold text-white"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingModule}
                style={{
                  background:
                    "linear-gradient(180deg, #16a34a 0%, #15803d 100%)",
                  borderColor: "#4ade80",
                }}
                className="flex-1 py-2.5 rounded-xl border text-xs font-extrabold uppercase tracking-wider text-white flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {savingModule ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Check size={14} />
                )}
                Registrar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL CONFIRMAR ELIMINACIÓN DE POS */}
      {sectorToDelete && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="kalu-adm-modal w-full max-w-sm rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold text-white">
              ¿Eliminar &ldquo;{sectorToDelete.label}&rdquo;?
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Este POS dejará de aparecer para cuentas nuevas. Las ventas y
              productos ya guardados por negocios existentes no se borran.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setSectorToDelete(null)}
                className="flex-1 kalu-adm-silver-btn py-2.5 rounded-xl text-xs font-bold text-white"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDeleteSector()}
                className="flex-1 kalu-adm-red-btn py-2.5 rounded-xl text-xs font-bold text-white"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        @keyframes kaluFiberFlow {
          from {
            stroke-dashoffset: 0;
          }
          to {
            stroke-dashoffset: -48;
          }
        }
        @keyframes kaluPinBreathGreen {
          0%,
          100% {
            box-shadow: 0 0 10px rgba(52, 211, 153, 0.65);
          }
          50% {
            box-shadow: 0 0 20px rgba(110, 231, 183, 0.95);
          }
        }
        @keyframes kaluPinBreathCyan {
          0%,
          100% {
            box-shadow: 0 0 10px rgba(34, 211, 238, 0.55);
          }
          50% {
            box-shadow: 0 0 18px rgba(103, 232, 249, 0.9);
          }
        }
        .kalu-fiber-pulse {
          animation: kaluFiberFlow 1.9s linear infinite;
        }
        .kalu-pin-glow-green {
          animation: kaluPinBreathGreen 2.6s ease-in-out infinite;
        }
        .kalu-pin-glow-cyan {
          animation: kaluPinBreathCyan 2.8s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}