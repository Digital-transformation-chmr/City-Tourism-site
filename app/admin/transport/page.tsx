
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
      <div className="flex h-[480px] items-center justify-center rounded-xl border bg-gray-50">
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
    <div className="min-h-screen space-y-8 p-4 md:p-8">

      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-gray-500">
            <RouteIcon size={16} />
            Адміністрування
            <span>/</span>
            Транспорт
          </div>

          <h1 className="text-3xl font-bold tracking-tight">
            Транспортні маршрути
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Керування автобусними та тролейбусними маршрутами Черкас
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={loadRoutes}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border px-4 py-3 text-sm transition hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
            Оновити
          </button>

          <button
            onClick={openCreate}
            className="flex items-center gap-2 rounded-xl bg-gray-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-gray-700"
          >
            <Plus size={18} />
            Додати маршрут
          </button>
        </div>
      </div>

      {/* STATISTICS */}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500">
              Усього маршрутів
            </span>
            <RouteIcon className="text-gray-400" size={20} />
          </div>

          <div className="mt-3 text-3xl font-bold">
            {routes.length}
          </div>
        </div>

        <div className="rounded-2xl border bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500">
              Автобуси
            </span>
            <Bus className="text-blue-600" size={20} />
          </div>

          <div className="mt-3 text-3xl font-bold">
            {busCount}
          </div>
        </div>

        <div className="rounded-2xl border bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500">
              Тролейбуси
            </span>
            <TramFront className="text-green-600" size={20} />
          </div>

          <div className="mt-3 text-3xl font-bold">
            {trolleybusCount}
          </div>
        </div>

        <div className="rounded-2xl border bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500">
              Активні
            </span>
            <CheckCircle2 className="text-green-600" size={20} />
          </div>

          <div className="mt-3 text-3xl font-bold">
            {activeCount}
          </div>
        </div>
      </div>

      {/* FILTERS */}

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Пошук за номером маршруту..."
            className="w-full rounded-xl border bg-white py-3 pl-10 pr-4 outline-none focus:border-gray-500"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(event) =>
            setTypeFilter(
              event.target.value as "all" | TransportType
            )
          }
          className="rounded-xl border bg-white px-4 py-3 outline-none"
        >
          <option value="all">Усі типи транспорту</option>
          <option value="bus">Автобуси</option>
          <option value="trolleybus">Тролейбуси</option>
        </select>
      </div>

      {/* ERROR */}

      {error && !modalOpen && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* ROUTES */}

      <div className="overflow-hidden rounded-2xl border bg-white">
        <div className="flex items-center justify-between border-b p-5">
          <h2 className="font-semibold">
            Список маршрутів
          </h2>

          <span className="text-sm text-gray-500">
            {filteredRoutes.length} маршрутів
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-48 items-center justify-center text-gray-500">
            <RefreshCw size={20} className="mr-2 animate-spin" />
            Завантаження...
          </div>
        ) : filteredRoutes.length === 0 ? (
          <div className="flex min-h-48 flex-col items-center justify-center text-center">
            <MapPin size={30} className="mb-3 text-gray-300" />

            <p className="font-medium">
              Маршрутів не знайдено
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Додай новий маршрут або зміни фільтри
            </p>
          </div>
        ) : (
          <div className="divide-y">
            {filteredRoutes.map((route) => (
              <div
                key={route.id}
                className="flex flex-col justify-between gap-4 p-5 transition hover:bg-gray-50 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-lg font-bold text-white"
                    style={{
                      backgroundColor: route.color || "#2563eb",
                    }}
                  >
                    {route.number}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">
                        Маршрут №{route.number}
                      </h3>

                      <span className="rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-600">
                        {route.transportType === "bus"
                          ? "Автобус"
                          : "Тролейбус"}
                      </span>

                      <span
                        className={`rounded-full px-2 py-1 text-xs ${
                          route.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {route.isActive ? "Активний" : "Неактивний"}
                      </span>
                    </div>

                    <p className="mt-1 text-sm text-gray-500">
                      {Array.isArray(route.path)
                        ? route.path.length
                        : 0}{" "}
                      координат маршруту
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => toggleActive(route)}
                    title="Змінити статус"
                    className="rounded-lg border p-2.5 text-gray-500 transition hover:bg-gray-100"
                  >
                    <Power size={17} />
                  </button>

                  <button
                    onClick={() => openEdit(route)}
                    className="flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm transition hover:bg-gray-100"
                  >
                    <Pencil size={16} />
                    Редагувати
                  </button>

                  <button
                    onClick={() => handleDelete(route)}
                    className="rounded-lg border border-red-200 p-2.5 text-red-600 transition hover:bg-red-50"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* =================================================
          MODAL
      ================================================= */}

      {modalOpen && (
        <div className="fixed inset-0 z-[1000] flex items-start justify-center overflow-y-auto bg-black/50 p-3 backdrop-blur-sm md:p-6">
          <div className="my-auto w-full max-w-6xl overflow-hidden rounded-2xl bg-white shadow-2xl">

            {/* MODAL HEADER */}

            <div className="flex items-center justify-between border-b p-5 md:px-7">
              <div>
                <h2 className="text-xl font-bold">
                  {editingRoute
                    ? `Редагування маршруту №${editingRoute.number}`
                    : "Новий транспортний маршрут"}
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Налаштування маршруту та його геометрії
                </p>
              </div>

              <button
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100"
              >
                <X size={22} />
              </button>
            </div>

            {/* MODAL CONTENT */}

            <div className="space-y-6 p-5 md:p-7">

              {/* FORM */}

              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Номер маршруту
                  </label>

                  <input
                    value={form.number}
                    onChange={(event) =>
                      updateForm("number", event.target.value)
                    }
                    placeholder="Наприклад: 7"
                    className="w-full rounded-xl border px-4 py-3 outline-none focus:border-gray-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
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
                    className="w-full rounded-xl border px-4 py-3 outline-none focus:border-gray-500"
                  >
                    <option value="bus">Автобус</option>
                    <option value="trolleybus">Тролейбус</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Колір маршруту
                  </label>

                  <div className="flex h-[50px] items-center gap-3 rounded-xl border px-3">
                    <input
                      type="color"
                      value={form.color}
                      onChange={(event) =>
                        updateForm("color", event.target.value)
                      }
                      className="h-8 w-10 cursor-pointer border-0 bg-transparent"
                    />

                    <span className="text-sm text-gray-500">
                      {form.color.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>

              {/* ACTIVE */}

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border p-4">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(event) =>
                    updateForm("isActive", event.target.checked)
                  }
                  className="h-4 w-4"
                />

                <div>
                  <p className="text-sm font-medium">
                    Активний маршрут
                  </p>

                  <p className="text-xs text-gray-500">
                    Маршрут буде доступний на публічній сторінці
                  </p>
                </div>
              </label>

              {/* MAP */}

              <div>
                <div className="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-semibold">
                      Геометрія маршруту
                    </h3>

                    <p className="mt-1 text-sm text-gray-500">
                      Натискай на карту, щоб додавати контрольні точки
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1.5 text-blue-700">
                      <span className="h-2 w-2 rounded-full bg-blue-600" />
                      OSRM
                    </span>

                    <span className="flex items-center gap-1 rounded-full bg-red-50 px-3 py-1.5 text-red-700">
                      <span className="h-2 w-2 rounded-full bg-red-500" />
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
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">
                    Контрольні точки
                  </p>

                  <p className="mt-1 text-xl font-bold">
                    {points.length}
                  </p>
                </div>

                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">
                    Координати маршруту
                  </p>

                  <p className="mt-1 text-xl font-bold">
                    {routeGeometry.length}
                  </p>
                </div>

                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">
                    Прямі ділянки
                  </p>

                  <p className="mt-1 text-xl font-bold">
                    {straightSegments.length}
                  </p>
                </div>

                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">
                    Зациклення
                  </p>

                  <p className="mt-1 text-xl font-bold">
                    {loop ? "Так" : "Ні"}
                  </p>
                </div>
              </div>

              {/* ERROR */}

              {error && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  <AlertCircle size={18} />
                  {error}
                </div>
              )}
            </div>

            {/* MODAL FOOTER */}

            <div className="flex flex-col-reverse justify-between gap-3 border-t bg-gray-50 p-5 sm:flex-row md:px-7">
              <button
                onClick={closeModal}
                disabled={saving}
                className="rounded-xl border bg-white px-5 py-3 text-sm font-medium transition hover:bg-gray-100 disabled:opacity-50"
              >
                Скасувати
              </button>

              <button
                onClick={handleSave}
                disabled={saving || routeGeometry.length < 2}
                className="flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-6 py-3 text-sm font-medium text-white transition hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {saving ? (
                  <>
                    <RefreshCw size={17} className="animate-spin" />
                    Збереження...
                  </>
                ) : (
                  <>
                    <Save size={17} />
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
