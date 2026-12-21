"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  Plus,
  Pencil,
  Trash2,
  Bus,
  TramFront,
  X,
  Save,
  RefreshCw,
  Search,
  MapPin,
  Route as RouteIcon,
  CheckCircle2,
  AlertCircle,
  Power,
} from "lucide-react";

import type { RoutePoint } from "@/app/admin/transport/RouteMapEditor";

/* =====================================================
   MAP EDITOR
===================================================== */

const RouteMapEditor = dynamic(
  () => import("@/app/admin/transport/RouteMapEditor"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[480px] items-center justify-center rounded-xl border border-black/10 bg-[var(--paper-l)]/70 text-sm text-black/55">
        Завантаження карти...
      </div>
    ),
  }
);

/* =====================================================
   TYPES
===================================================== */

type TransportType = "bus" | "trolleybus";

interface TransportRoute {
  id: number;
  number: string;
  transportType: TransportType;
  color: string;
  path: RoutePoint[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface RouteForm {
  number: string;
  transportType: TransportType;
  color: string;
  isActive: boolean;
}

const DEFAULT_FORM: RouteForm = {
  number: "",
  transportType: "bus",
  color: "#2563eb",
  isActive: true,
};

/* =====================================================
   PAGE
===================================================== */

export default function TransportAdminPage() {
  const [routes, setRoutes] = useState<TransportRoute[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoute, setEditingRoute] =
    useState<TransportRoute | null>(null);

  const [form, setForm] = useState<RouteForm>(DEFAULT_FORM);

  // Контрольні точки
  const [points, setPoints] = useState<RoutePoint[]>([]);

  // Повна геометрія маршруту
  const [routeGeometry, setRouteGeometry] = useState<RoutePoint[]>([]);

  // Геометрія, завантажена з БД
  const [initialGeometry, setInitialGeometry] = useState<RoutePoint[]>([]);

  // Прямі ділянки між контрольними точками
  const [straightSegments, setStraightSegments] = useState<number[]>([]);

  // Зациклення
  const [loop, setLoop] = useState(false);

  // Фільтрація
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<
    "all" | TransportType
  >("all");

  const [error, setError] = useState("");

  /* =====================================================
     LOAD ROUTES
  ===================================================== */

  const loadRoutes = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/transport-routes", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Не вдалося завантажити маршрути");
      }

      const data = await response.json();

      const loadedRoutes = Array.isArray(data)
        ? data
        : data.routes ?? [];

      setRoutes(loadedRoutes);
    } catch (err) {
      console.error(err);

      setError(
        err instanceof Error
          ? err.message
          : "Помилка завантаження маршрутів"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoutes();
  }, [loadRoutes]);

  /* =====================================================
     RESET FORM
  ===================================================== */

  const resetEditor = () => {
    setForm(DEFAULT_FORM);

    setPoints([]);
    setRouteGeometry([]);
    setInitialGeometry([]);

    setStraightSegments([]);
    setLoop(false);

    setEditingRoute(null);
    setError("");
  };

  /* =====================================================
     CREATE
  ===================================================== */

  const openCreate = () => {
    resetEditor();
    setModalOpen(true);
  };

  /* =====================================================
     EDIT
  ===================================================== */

  const openEdit = (route: TransportRoute) => {
    const savedGeometry = Array.isArray(route.path)
      ? route.path
      : [];

    setEditingRoute(route);

    setForm({
      number: String(route.number ?? ""),
      transportType: route.transportType ?? "bus",
      color: route.color ?? "#2563eb",
      isActive: route.isActive ?? true,
    });

    // Завантажуємо збережену геометрію.
    // OSRM повторно її не будує.
    setPoints([]);
    setRouteGeometry(savedGeometry);
    setInitialGeometry(savedGeometry);

    setStraightSegments([]);
    setLoop(false);

    setError("");
    setModalOpen(true);
  };

  /* =====================================================
     CLOSE MODAL
  ===================================================== */

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    resetEditor();
  };

  /* =====================================================
     SAVE ROUTE
  ===================================================== */

  const handleSave = async () => {
    if (!form.number.trim()) {
      setError("Вкажи номер маршруту");
      return;
    }

    if (routeGeometry.length < 2) {
      setError("Спочатку побудуй маршрут на карті");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        ...form,
        number: form.number.trim(),
        path: routeGeometry,
      };

      const url = editingRoute
        ? `/api/transport-routes/${editingRoute.id}`
        : "/api/transport-routes";

      const response = await fetch(url, {
        method: editingRoute ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.error ||
            data?.message ||
            "Не вдалося зберегти маршрут"
        );
      }

      setModalOpen(false);
      resetEditor();

      await loadRoutes();
    } catch (err) {
      console.error(err);

      setError(
        err instanceof Error
          ? err.message
          : "Помилка збереження маршруту"
      );
    } finally {
      setSaving(false);
    }
  };

  /* =====================================================
     DELETE ROUTE
  ===================================================== */

  const handleDelete = async (route: TransportRoute) => {
    const confirmed = window.confirm(
      `Видалити маршрут №${route.number}?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `/api/transport-routes/${route.id}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.error || "Не вдалося видалити маршрут"
        );
      }

      await loadRoutes();
    } catch (err) {
      console.error(err);

      alert(
        err instanceof Error
          ? err.message
          : "Помилка видалення"
      );
    }
  };

  /* =====================================================
     TOGGLE ACTIVE
  ===================================================== */

  const toggleActive = async (route: TransportRoute) => {
    try {
      const response = await fetch(
        `/api/transport-routes/${route.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            number: route.number,
            transportType: route.transportType,
            color: route.color,
            path: route.path,
            isActive: !route.isActive,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Не вдалося змінити статус маршруту");
      }

      await loadRoutes();
    } catch (err) {
      console.error(err);

      alert(
        err instanceof Error
          ? err.message
          : "Помилка зміни статусу"
      );
    }
  };

  /* =====================================================
     FILTER
  ===================================================== */

  const filteredRoutes = routes.filter((route) => {
    const matchesSearch = String(route.number)
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesType =
      typeFilter === "all" ||
      route.transportType === typeFilter;

    return matchesSearch && matchesType;
  });

  const busCount = routes.filter(
    (route) => route.transportType === "bus"
  ).length;

  const trolleybusCount = routes.filter(
    (route) => route.transportType === "trolleybus"
  ).length;

  const activeCount = routes.filter(
    (route) => route.isActive
  ).length;

  /* =====================================================
     FORM UPDATE
  ===================================================== */

  const updateForm = <K extends keyof RouteForm>(
    key: K,
    value: RouteForm[K]
  ) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <div className="min-h-screen bg-[var(--paper-l)] text-[var(--ink)]">
      <div className="mx-auto max-w-[1440px] space-y-6 px-5 py-7 sm:px-8 lg:px-10">
        {/* HEADER */}
        <header className="flex flex-col gap-4 border-b border-black/10 pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.15em] text-[var(--accent)]">
              <RouteIcon size={14} />
              <span>Адміністративна панель</span>
              <span className="text-black/30">/</span>
              <span>Транспорт</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl lg:text-4xl">
              Транспортні маршрути
            </h1>

            <p className="mt-2 text-sm text-black/60 sm:text-base">
              Керування автобусними та тролейбусними маршрутами
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={loadRoutes}
              disabled={loading}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-black/12 bg-white px-4 py-2.5 text-sm font-medium text-[var(--ink)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors hover:border-black/25 hover:bg-black/[0.02] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                size={15}
                className={loading ? "animate-spin" : ""}
              />
              Оновити
            </button>

            <button
              type="button"
              onClick={openCreate}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:brightness-110"
            >
              <Plus size={16} />
              Додати маршрут
            </button>
          </div>
        </header>

        {/* STATISTICS */}
        <section
          aria-label="Статистика маршрутів"
          className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
        >
          <div className="rounded-2xl border border-black/10 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-black/55 sm:text-sm">
                Усього маршрутів
              </span>
              <RouteIcon className="text-black/40" size={18} />
            </div>

            <div className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums text-[var(--ink)] sm:text-3xl">
              {routes.length}
            </div>
          </div>

          <div className="rounded-2xl border border-black/10 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-black/55 sm:text-sm">
                Автобуси
              </span>
              <Bus className="text-blue-700" size={18} />
            </div>

            <div className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums text-[var(--ink)] sm:text-3xl">
              {busCount}
            </div>
          </div>

          <div className="rounded-2xl border border-black/10 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-black/55 sm:text-sm">
                Тролейбуси
              </span>
              <TramFront className="text-green-700" size={18} />
            </div>

            <div className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums text-[var(--ink)] sm:text-3xl">
              {trolleybusCount}
            </div>
          </div>

          <div className="rounded-2xl border border-black/10 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-black/55 sm:text-sm">
                Активні
              </span>
              <CheckCircle2 className="text-green-700" size={18} />
            </div>

            <div className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums text-[var(--ink)] sm:text-3xl">
              {activeCount}
            </div>
          </div>
        </section>

        {/* FILTERS */}
        <section
          aria-label="Фільтри маршрутів"
          className="rounded-2xl border border-black/10 bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-black/40"
              />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Пошук за номером маршруту..."
                className="w-full rounded-xl border border-black/10 bg-[var(--paper-l)]/70 py-2.5 pl-10 pr-3.5 text-sm text-[var(--ink)] outline-none transition-colors placeholder:text-black/40 focus:border-black/30 focus:bg-white"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(event) =>
                setTypeFilter(
                  event.target.value as "all" | TransportType
                )
              }
              className="cursor-pointer rounded-xl border border-black/10 bg-[var(--paper-l)]/70 px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none transition-colors focus:border-black/30 focus:bg-white"
            >
              <option value="all">Усі типи транспорту</option>
              <option value="bus">Автобуси</option>
              <option value="trolleybus">Тролейбуси</option>
            </select>
          </div>
        </section>

        {/* ERROR */}
        {error && !modalOpen && (
          <div className="flex items-center gap-2 rounded-xl border border-red-500/25 bg-red-500/[0.07] px-4 py-3 text-sm text-red-800">
            <AlertCircle size={17} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* ROUTES */}
        <section
          aria-label="Список маршрутів"
          className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
        >
          <div className="flex items-center justify-between border-b border-black/10 bg-[var(--paper-l)]/55 px-5 py-3.5">
            <h2 className="text-sm font-bold text-[var(--ink)] sm:text-base">
              Список маршрутів
            </h2>

            <span className="text-xs tabular-nums text-black/55 sm:text-sm">
              {filteredRoutes.length} маршрутів
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-48 items-center justify-center text-sm text-black/55">
              <RefreshCw size={18} className="mr-2 animate-spin text-black/45" />
              Завантаження...
            </div>
          ) : filteredRoutes.length === 0 ? (
            <div className="flex min-h-48 flex-col items-center justify-center px-6 py-12 text-center">
              <MapPin size={28} className="mb-3 text-black/30" />

              <p className="text-sm font-semibold text-[var(--ink)]">
                Маршрутів не знайдено
              </p>

              <p className="mt-1 text-xs text-black/55 sm:text-sm">
                Додай новий маршрут або зміни фільтри
              </p>
            </div>
          ) : (
            <div className="divide-y divide-black/10">
              {filteredRoutes.map((route) => (
                <div
                  key={route.id}
                  className="flex flex-col justify-between gap-4 p-4 transition-colors hover:bg-[var(--paper-l)]/55 sm:flex-row sm:items-center sm:p-5"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-base font-bold tabular-nums text-white shadow-[0_1px_2px_rgba(0,0,0,0.08)] sm:h-14 sm:w-14 sm:text-lg"
                      style={{
                        backgroundColor: route.color || "#2563eb",
                      }}
                    >
                      {route.number}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold tabular-nums text-[var(--ink)] sm:text-base">
                          Маршрут №{route.number}
                        </h3>

                        <span className="inline-flex rounded-full border border-black/10 bg-[var(--paper-l)] px-2.5 py-0.5 text-xs font-medium text-black/70">
                          {route.transportType === "bus"
                            ? "Автобус"
                            : "Тролейбус"}
                        </span>

                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            route.isActive
                              ? "border-green-500/30 bg-green-500/10 text-green-800"
                              : "border-black/10 bg-black/[0.04] text-black/55"
                          }`}
                        >
                          {route.isActive ? "Активний" : "Неактивний"}
                        </span>
                      </div>

                      <p className="mt-1 text-xs tabular-nums text-black/55 sm:text-sm">
                        {Array.isArray(route.path)
                          ? route.path.length
                          : 0}{" "}
                        координат маршруту
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleActive(route)}
                      title="Змінити статус"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-black/12 bg-white text-black/65 transition-colors hover:border-black/25 hover:bg-[var(--paper-l)] hover:text-[var(--ink)]"
                    >
                      <Power size={15} />
                    </button>

                    <button
                      type="button"
                      onClick={() => openEdit(route)}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-black/12 bg-white px-3.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-black/25 hover:bg-[var(--paper-l)] sm:text-sm"
                    >
                      <Pencil size={14} />
                      Редагувати
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(route)}
                      title="Видалити"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-red-500/25 bg-red-500/[0.05] text-red-700 transition-colors hover:border-red-500/40 hover:bg-red-500/10"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* =================================================
          MODAL
      ================================================= */}

      {modalOpen && (
        <div
          className="fixed inset-0 z-[1000] flex items-start justify-center overflow-y-auto bg-black/45 p-3 backdrop-blur-[2px] md:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              closeModal();
            }
          }}
        >
          <div className="my-auto w-full max-w-6xl overflow-hidden rounded-2xl border border-black/12 bg-white text-[var(--ink)] shadow-xl">
            {/* MODAL HEADER */}
            <div className="flex items-center justify-between gap-4 border-b border-black/10 bg-[var(--paper-l)]/55 px-5 py-4 md:px-7">
              <div>
                <h2 className="text-lg font-bold tracking-tight tabular-nums sm:text-xl">
                  {editingRoute
                    ? `Редагування маршруту №${editingRoute.number}`
                    : "Новий транспортний маршрут"}
                </h2>

                <p className="mt-0.5 text-xs text-black/60 sm:text-sm">
                  Налаштування маршруту та його геометрії
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Закрити"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-black/10 bg-white text-black/60 transition hover:bg-black/[0.04] hover:text-[var(--ink)] disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            {/* MODAL CONTENT */}
            <div className="space-y-5 p-5 md:p-7">
              {/* FORM */}
              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-black/55">
                    Номер маршруту
                  </label>

                  <input
                    value={form.number}
                    onChange={(event) =>
                      updateForm("number", event.target.value)
                    }
                    placeholder="Наприклад: 7"
                    className="w-full rounded-xl border border-black/12 bg-[var(--paper-l)]/70 px-4 py-2.5 text-sm text-[var(--ink)] outline-none transition-colors placeholder:text-black/40 focus:border-[var(--accent)] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-black/55">
                    Тип транспорту
                  </label>

                  <select
                    value={form.transportType}
                    onChange={(event) =>
                      updateForm(
                        "transportType",
                        event.target.value as TransportType
                      )
                    }
                    className="w-full cursor-pointer rounded-xl border border-black/12 bg-[var(--paper-l)]/70 px-4 py-2.5 text-sm text-[var(--ink)] outline-none transition-colors focus:border-[var(--accent)] focus:bg-white"
                  >
                    <option value="bus">Автобус</option>
                    <option value="trolleybus">Тролейбус</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-black/55">
                    Колір маршруту
                  </label>

                  <div className="flex h-[42px] items-center gap-3 rounded-xl border border-black/12 bg-[var(--paper-l)]/70 px-3">
                    <input
                      type="color"
                      value={form.color}
                      onChange={(event) =>
                        updateForm("color", event.target.value)
                      }
                      className="h-7 w-9 cursor-pointer border-0 bg-transparent"
                    />

                    <span className="font-mono text-xs text-black/65">
                      {form.color.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>

              {/* ACTIVE */}
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-black/10 bg-[var(--paper-l)]/60 p-3.5 transition-colors hover:border-black/20">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(event) =>
                    updateForm("isActive", event.target.checked)
                  }
                  className="h-4 w-4 accent-[var(--accent)]"
                />

                <div>
                  <p className="text-sm font-medium text-[var(--ink)]">
                    Активний маршрут
                  </p>

                  <p className="text-xs text-black/55">
                    Маршрут буде доступний на публічній сторінці
                  </p>
                </div>
              </label>

              {/* MAP */}
              <div>
                <div className="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--ink)] sm:text-base">
                      Геометрія маршруту
                    </h3>

                    <p className="mt-0.5 text-xs text-black/60 sm:text-sm">
                      Натискай на карту, щоб додавати контрольні точки
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs font-medium">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/25 bg-blue-500/10 px-3 py-1 text-blue-800">
                      <span className="h-2 w-2 rounded-full bg-blue-600" />
                      OSRM
                    </span>

                    <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/25 bg-red-500/10 px-3 py-1 text-red-800">
                      <span className="h-2 w-2 rounded-full bg-red-600" />
                      Пряма ділянка
                    </span>
                  </div>
                </div>

                <RouteMapEditor
                  points={points}
                  setPoints={(newPoints) => {
                    // Коли починаємо нове редагування,
                    // стару геометрію більше не використовуємо.
                    setInitialGeometry([]);
                    setRouteGeometry([]);
                    setPoints(newPoints);
                  }}
                  setRouteGeometry={setRouteGeometry}
                  initialGeometry={initialGeometry}
                  straightSegments={straightSegments}
                  setStraightSegments={setStraightSegments}
                  loop={loop}
                  setLoop={setLoop}
                />
              </div>

              {/* ROUTE INFO */}
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <div className="rounded-xl border border-black/10 bg-[var(--paper-l)]/70 p-4">
                  <p className="text-xs text-black/55">
                    Контрольні точки
                  </p>

                  <p className="mt-1 text-xl font-bold tabular-nums text-[var(--ink)]">
                    {points.length}
                  </p>
                </div>

                <div className="rounded-xl border border-black/10 bg-[var(--paper-l)]/70 p-4">
                  <p className="text-xs text-black/55">
                    Координати маршруту
                  </p>

                  <p className="mt-1 text-xl font-bold tabular-nums text-[var(--ink)]">
                    {routeGeometry.length}
                  </p>
                </div>

                <div className="rounded-xl border border-black/10 bg-[var(--paper-l)]/70 p-4">
                  <p className="text-xs text-black/55">
                    Прямі ділянки
                  </p>

                  <p className="mt-1 text-xl font-bold tabular-nums text-[var(--ink)]">
                    {straightSegments.length}
                  </p>
                </div>

                <div className="rounded-xl border border-black/10 bg-[var(--paper-l)]/70 p-4">
                  <p className="text-xs text-black/55">
                    Зациклення
                  </p>

                  <p className="mt-1 text-xl font-bold text-[var(--ink)]">
                    {loop ? "Так" : "Ні"}
                  </p>
                </div>
              </div>

              {/* ERROR */}
              {error && (
                <div className="flex items-center gap-2 rounded-xl border border-red-500/25 bg-red-500/[0.07] px-4 py-3 text-sm text-red-800">
                  <AlertCircle size={17} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            {/* MODAL FOOTER */}
            <div className="flex flex-col-reverse justify-between gap-3 border-t border-black/10 bg-[var(--paper-l)]/55 px-5 py-4 sm:flex-row md:px-7">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="cursor-pointer rounded-xl border border-black/12 bg-white px-5 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-black/[0.03] disabled:opacity-50"
              >
                Скасувати
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={saving || routeGeometry.length < 2}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {saving ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    Збереження...
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    {editingRoute
                      ? "Зберегти зміни"
                      : "Створити маршрут"}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}