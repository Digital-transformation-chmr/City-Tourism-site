"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Place = {
  id: number;
  title: string;
  subtitle?: string | null;
  address?: string | null;
  images?: string[] | null;
  status?: string;
  lat?: number | string | null;
  lng?: number | string | null;
};

type RouteFeature = {
  type: "Feature";
  geometry: {
    type: "LineString";
    coordinates: [number, number][];
  };
  properties: {
    distance: number;
    duration: number;
    profile: string;
    placeIds: number[];
    generatedAt: string;
  };
};

export type Excursion = {
  id?: number;
  title: string;
  slug: string;
  subtitle: string;
  description: string;
  coverImage: string;
  duration: number;
  placeIds: number[];
  status: string;
  path: RouteFeature | null;
  isLoop: boolean;
  routeUpdatedAt: string | null;
};

const EMPTY_EXCURSION: Excursion = {
  title: "",
  slug: "",
  subtitle: "",
  description: "",
  coverImage: "",
  duration: 120,
  placeIds: [],
  status: "draft",
  path: null,
  isLoop: false,
  routeUpdatedAt: null,
};

const STORAGE_KEY = "excursion_draft";

const WALKING_ROUTER =
  "https://routing.openstreetmap.de/routed-foot/route/v1/driving/";

const inputClass =
  "w-full rounded-xl border border-black/12 bg-[var(--paper-l)]/70  py-2.5 pl-3 text-sm text-[var(--ink)] outline-none transition-colors placeholder:text-black/40 focus:border-[var(--accent)] focus:bg-white";

const labelClass =
  "mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-black/55";

function generateSlug(value: string) {
  const transliteration: Record<string, string> = {
    а: "a", б: "b", в: "v", г: "h", ґ: "g",
    д: "d", е: "e", є: "ye", ж: "zh", з: "z",
    и: "y", і: "i", ї: "yi", й: "y", к: "k",
    л: "l", м: "m", н: "n", о: "o", п: "p",
    р: "r", с: "s", т: "t", у: "u", ф: "f",
    х: "kh", ц: "ts", ч: "ch", ш: "sh",
    щ: "shch", ь: "", ю: "yu", я: "ya",
    ы: "y", э: "e", ё: "yo", ъ: "",
  };

  return value
    .toLowerCase()
    .split("")
    .map((char) => transliteration[char] ?? char)
    .join("")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatDistance(meters: number) {
  if (!Number.isFinite(meters)) return "—";

  return meters >= 1000
    ? `${(meters / 1000).toFixed(2)} км`
    : `${Math.round(meters)} м`;
}

function formatDuration(seconds: number) {
  if (!Number.isFinite(seconds)) return "—";

  const minutes = Math.round(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  if (hours === 0) return `${minutes} хв.`;

  return `${hours} год. ${rest} хв.`;
}

function isRouteFeature(value: unknown): value is RouteFeature {
  if (!value || typeof value !== "object") return false;

  const candidate = value as RouteFeature;

  return (
    candidate.type === "Feature" &&
    candidate.geometry?.type === "LineString" &&
    Array.isArray(candidate.geometry.coordinates)
  );
}

export default function AdminExcursionPage({
  initialData,
}: {
  initialData?: Excursion;
}) {
  const router = useRouter();

  const [excursion, setExcursion] = useState<Excursion>({
    ...EMPTY_EXCURSION,
    ...(initialData ?? {}),
    placeIds: initialData?.placeIds ?? [],
    path: isRouteFeature(initialData?.path) ? initialData.path : null,
    isLoop: Boolean(initialData?.isLoop),
    routeUpdatedAt: initialData?.routeUpdatedAt ?? null,
  });

  const [places, setPlaces] = useState<Place[]>([]);
  const [placesLoading, setPlacesLoading] = useState(true);

  const [isPlaceModalOpen, setIsPlaceModalOpen] = useState(false);
  const [tempPlaceIds, setTempPlaceIds] = useState<number[]>([]);
  const [placeSearch, setPlaceSearch] = useState("");

  const [slugManuallyEdited, setSlugManuallyEdited] = useState(
    Boolean(initialData?.slug)
  );

  const [isClient, setIsClient] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [buildingRoute, setBuildingRoute] = useState(false);

  const [routeError, setRouteError] = useState("");
  const [routeMessage, setRouteMessage] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const draftKey = initialData?.id
    ? `${STORAGE_KEY}_edit_${initialData.id}`
    : `${STORAGE_KEY}_new`;

  useEffect(() => {
    async function loadPlaces() {
      try {
        const res = await fetch("/api/places");

        if (!res.ok) {
          throw new Error("Не вдалося завантажити місця");
        }

        const data = await res.json();
        setPlaces(Array.isArray(data) ? data : data.places ?? []);
      } catch (error) {
        console.error(error);
      } finally {
        setPlacesLoading(false);
      }
    }

    loadPlaces();
  }, []);

  useEffect(() => {
    setIsClient(true);

    try {
      const saved = localStorage.getItem(draftKey);

      if (saved) {
        const parsed = JSON.parse(saved);

        if (!initialData?.id) {
          delete parsed.id;
        }

        setExcursion({
          ...EMPTY_EXCURSION,
          ...parsed,
          placeIds: Array.isArray(parsed.placeIds)
            ? parsed.placeIds.map(Number)
            : [],
          path: isRouteFeature(parsed.path) ? parsed.path : null,
          isLoop: Boolean(parsed.isLoop),
          routeUpdatedAt: parsed.routeUpdatedAt ?? null,
        });

        setSlugManuallyEdited(Boolean(parsed.slug));
      } else if (initialData) {
        setExcursion({
          ...EMPTY_EXCURSION,
          ...initialData,
          placeIds: initialData.placeIds ?? [],
          path: isRouteFeature(initialData.path) ? initialData.path : null,
          isLoop: Boolean(initialData.isLoop),
          routeUpdatedAt: initialData.routeUpdatedAt ?? null,
        });

        setSlugManuallyEdited(Boolean(initialData.slug));
      }
    } catch (error) {
      console.error("Помилка відновлення чернетки:", error);
    }
  }, [draftKey, initialData]);

  useEffect(() => {
    if (!isClient) return;

    localStorage.setItem(draftKey, JSON.stringify(excursion));
  }, [excursion, isClient, draftKey]);

  const updateField = <K extends keyof Excursion>(
    key: K,
    value: Excursion[K]
  ) => {
    setExcursion((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const filteredPlaces = useMemo(() => {
    const query = placeSearch.toLowerCase().trim();

    return places.filter((place) =>
      place.title.toLowerCase().includes(query)
    );
  }, [places, placeSearch]);

  const selectedPlaces = useMemo(() => {
    return excursion.placeIds
      .map((id) => places.find((place) => place.id === id))
      .filter((place): place is Place => Boolean(place));
  }, [excursion.placeIds, places]);

  const isRouteOutdated = useMemo(() => {
    if (!excursion.path) return true;

    const savedIds = excursion.path.properties?.placeIds;

    if (!Array.isArray(savedIds)) return true;

    return (
      savedIds.length !== excursion.placeIds.length ||
      savedIds.some((id, index) => id !== excursion.placeIds[index])
    );
  }, [excursion.path, excursion.placeIds]);

  const openPlaceModal = () => {
    setTempPlaceIds([...excursion.placeIds]);
    setPlaceSearch("");
    setIsPlaceModalOpen(true);
  };

  const toggleTempPlace = (id: number) => {
    setTempPlaceIds((prev) =>
      prev.includes(id)
        ? prev.filter((placeId) => placeId !== id)
        : [...prev, id]
    );
  };

  const confirmPlaceSelection = () => {
    setExcursion((prev) => ({
      ...prev,
      placeIds: tempPlaceIds,
    }));

    setIsPlaceModalOpen(false);
  };

  const togglePlace = (id: number) => {
    setExcursion((prev) => ({
      ...prev,
      placeIds: prev.placeIds.includes(id)
        ? prev.placeIds.filter((placeId) => placeId !== id)
        : [...prev.placeIds, id],
    }));
  };

  const movePlace = (index: number, direction: -1 | 1) => {
    setExcursion((prev) => {
      const newPlaceIds = [...prev.placeIds];
      const targetIndex = index + direction;

      if (targetIndex < 0 || targetIndex >= newPlaceIds.length) {
        return prev;
      }

      [newPlaceIds[index], newPlaceIds[targetIndex]] = [
        newPlaceIds[targetIndex],
        newPlaceIds[index],
      ];

      return {
        ...prev,
        placeIds: newPlaceIds,
      };
    });
  };

  const buildWalkingRoute = async () => {
    setRouteError("");
    setRouteMessage("");

    if (excursion.placeIds.length < 2) {
      setRouteError(
        "Для побудови маршруту потрібно вибрати щонайменше два місця."
      );
      return;
    }

    const orderedPlaces = excursion.placeIds
      .map((id) => places.find((place) => place.id === id))
      .filter((place): place is Place => Boolean(place));

    if (orderedPlaces.length !== excursion.placeIds.length) {
      setRouteError(
        "Не вдалося знайти всі вибрані місця. Онови список місць."
      );
      return;
    }

    const placesWithoutCoordinates = orderedPlaces.filter((place) => {
      const lat = Number(place.lat);
      const lng = Number(place.lng);

      return (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        (lat === 0 && lng === 0)
      );
    });

    if (placesWithoutCoordinates.length > 0) {
      setRouteError(
        `Не задані координати для: ${placesWithoutCoordinates
          .map((place) => place.title)
          .join(", ")}`
      );
      return;
    }

    const coordinates = orderedPlaces
      .map((place) => `${Number(place.lng)},${Number(place.lat)}`)
      .join(";");

    setBuildingRoute(true);

    try {
      const url =
        `${WALKING_ROUTER}${coordinates}` +
        "?overview=full&geometries=geojson&steps=false";

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Помилка маршрутизатора: HTTP ${response.status}`);
      }

      const result = await response.json();

      if (result.code !== "Ok" || !result.routes?.[0]?.geometry) {
        throw new Error(
          result.message || "Маршрутизатор не зміг побудувати маршрут."
        );
      }

      const route = result.routes[0];
      const generatedAt = new Date().toISOString();

      const path: RouteFeature = {
        type: "Feature",
        geometry: {
          type: "LineString",
          coordinates: route.geometry.coordinates,
        },
        properties: {
          distance: Number(route.distance) || 0,
          duration: Number(route.duration) || 0,
          profile: "foot",
          placeIds: [...excursion.placeIds],
          generatedAt,
        },
      };

      setExcursion((prev) => ({
        ...prev,
        path,
        isLoop: false,
        routeUpdatedAt: generatedAt,
      }));

      setRouteMessage(
        `Маршрут побудовано: ${formatDistance(route.distance)} · ${formatDuration(route.duration)}`
      );
    } catch (error) {
      console.error("Помилка побудови пішохідного маршруту:", error);

      setRouteError(
        error instanceof Error
          ? error.message
          : "Не вдалося побудувати маршрут."
      );
    } finally {
      setBuildingRoute(false);
    }
  };

  const uploadCover = async (file: File) => {
    const formData = new FormData();
    formData.append("files", file);

    setUploading(true);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      const data = await res.json();

      if (data.urls?.[0]) {
        updateField("coverImage", data.urls[0]);
      }
    } catch (error) {
      console.error(error);
      alert("Помилка завантаження обкладинки");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!excursion.title.trim()) {
      alert("Введіть назву екскурсії");
      return;
    }

    if (!excursion.slug.trim()) {
      alert("Введіть slug екскурсії");
      return;
    }

    if (!excursion.description.trim()) {
      alert("Введіть опис екскурсії");
      return;
    }

    if (excursion.placeIds.length >= 2 && isRouteOutdated) {
      const shouldContinue = confirm(
        "Маршрут ще не побудований або застарів. Зберегти екскурсію без оновлення маршруту?"
      );

      if (!shouldContinue) return;
    }

    setSaving(true);

    const isEdit = Boolean(excursion.id);

    const dataToSend = {
      ...excursion,
      title: excursion.title.trim(),
      slug: excursion.slug.trim(),
      subtitle: (excursion.subtitle ?? "").trim(),
      description: excursion.description.trim(),
      coverImage: (excursion.coverImage ?? "").trim() || null,
      duration: Math.max(1, Number(excursion.duration) || 120),
      placeIds: excursion.placeIds.map(Number),
      status: excursion.status,
      path: excursion.path,
      isLoop: excursion.isLoop,
      routeUpdatedAt: excursion.routeUpdatedAt,
    };

    try {
      const res = await fetch(
        `/api/excursions${isEdit ? `/${excursion.id}` : ""}`,
        {
          method: isEdit ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(dataToSend),
        }
      );

      if (!res.ok) {
        const errorText = await res.text();
        console.error("API ERROR:", errorText);
        alert("Помилка збереження екскурсії");
        return;
      }

      const data = await res.json();

      localStorage.removeItem(draftKey);

      alert(isEdit ? "Екскурсію оновлено" : "Екскурсію створено");

      if (!isEdit && data.id) {
        router.push(`/admin/excursions/${data.id}`);
      }
    } catch (error) {
      console.error(error);
      alert("Помилка мережі");
    } finally {
      setSaving(false);
    }
  };

  const clearDraft = () => {
    if (!confirm("Видалити всі незбережені зміни?")) return;

    localStorage.removeItem(draftKey);

    setExcursion(
      initialData
        ? {
            ...EMPTY_EXCURSION,
            ...initialData,
            placeIds: initialData.placeIds ?? [],
            path: isRouteFeature(initialData.path)
              ? initialData.path
              : null,
            isLoop: Boolean(initialData.isLoop),
            routeUpdatedAt: initialData.routeUpdatedAt ?? null,
          }
        : EMPTY_EXCURSION
    );

    setSlugManuallyEdited(Boolean(initialData?.slug));
    setRouteError("");
    setRouteMessage("");
  };

  return (
    <div className="excursion-admin min-h-screen bg-[var(--paper-l)] text-[var(--ink)]">
      <div className="mx-auto max-w-[1440px] space-y-6 px-5 py-7 sm:px-8 lg:px-10">
        {/* HEADER */}
        <header className="flex flex-col gap-4 border-b border-black/10 pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-[var(--accent)]">
              Адміністративна панель
            </p>

            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl lg:text-4xl">
              {excursion.id ? "Редагування екскурсії" : "Нова екскурсія"}
            </h1>

            <p className="mt-2 text-sm text-black/60 sm:text-base">
              Створення туристичного маршруту містом
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={clearDraft}
              className="cursor-pointer rounded-xl border border-black/12 bg-white px-4 py-2.5 text-sm font-medium text-black/70 transition-colors hover:border-black/25 hover:text-[var(--ink)]"
            >
              Очистити чернетку
            </button>

            <button
              type="button"
              onClick={() => router.push("/admin/tableexc")}
              className="cursor-pointer rounded-xl border border-black/12 bg-white px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-black/25 hover:bg-black/[0.02]"
            >
              До списку
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="cursor-pointer rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving
                ? "Збереження..."
                : excursion.id
                  ? "Зберегти зміни"
                  : "Створити екскурсію"}
            </button>
          </div>
        </header>

        {/* COVER */}
        <section className="relative overflow-hidden rounded-2xl border border-black/10 bg-[var(--paper-r)] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="relative flex min-h-[280px] items-center justify-center md:min-h-[360px]">
            {excursion.coverImage ? (
              <img
                src={excursion.coverImage}
                alt={excursion.title}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-black/35">
                <svg
                  width="52"
                  height="52"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.2"
                >
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <path d="m21 15-5-5L5 21" />
                </svg>
                <span className="text-sm font-medium">
                  Обкладинка екскурсії
                </span>
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/20" />

            <div className="relative z-10 max-w-3xl px-6 text-center">
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-white/75">
                Туристичний маршрут
              </p>

              <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
                {excursion.title || "Назва екскурсії"}
              </h2>

              <p className="mt-3 text-sm text-white/80 sm:text-base">
                {excursion.subtitle || "Підзаголовок"}
              </p>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="absolute right-4 top-4 z-20 cursor-pointer rounded-xl border border-white/25 bg-black/55 px-4 py-2 text-xs font-medium text-white backdrop-blur-sm transition hover:bg-black/75 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              {uploading ? "Завантаження..." : "Змінити обкладинку"}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) uploadCover(file);
                e.target.value = "";
              }}
            />
          </div>
        </section>

        {/* CONTENT */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <section className="space-y-5 rounded-2xl border border-black/10 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] lg:col-span-2 sm:p-6">
            <div>
              <label className={labelClass}>Назва екскурсії</label>

              <input
                className={inputClass}
                placeholder="Наприклад, Історичні Черкаси"
                value={excursion.title}
                onChange={(e) => {
                  const title = e.target.value;

                  setExcursion((prev) => ({
                    ...prev,
                    title,
                    slug: slugManuallyEdited
                      ? prev.slug
                      : generateSlug(title),
                  }));
                }}
              />
            </div>

            <div>
              <label className={labelClass}>Slug (URL)</label>

              <div className="flex items-center gap-2.5">
                <span className="shrink-0 rounded-xl border border-black/10 bg-[var(--paper-l)] px-3 py-2.5 font-mono text-xs text-black/55">
                  /excursions/
                </span>

                <input
                  className={`${inputClass} font-mono text-xs sm:text-sm`}
                  placeholder="istorichni-cherkasy"
                  value={excursion.slug}
                  onChange={(e) => {
                    setSlugManuallyEdited(true);
                    updateField("slug", generateSlug(e.target.value));
                  }}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Опис екскурсії</label>

              <textarea
                className={`${inputClass} min-h-[280px] resize-y leading-relaxed`}
                placeholder="Розкажіть про маршрут, його особливості та цікаві місця..."
                value={excursion.description}
                onChange={(e) =>
                  updateField("description", e.target.value)
                }
              />
            </div>
          </section>

          {/* SIDEBAR */}
          <aside className="space-y-5 rounded-2xl border border-black/10 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-6">
            <div className="border-b border-black/10 pb-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                Налаштування
              </p>
              <h3 className="mt-1 text-lg font-bold text-[var(--ink)]">
                Параметри
              </h3>
            </div>

            <div>
              <label className={labelClass}>Підзаголовок</label>

              <textarea
                className={`${inputClass} min-h-[96px] resize-y`}
                placeholder="Короткий опис"
                value={excursion.subtitle}
                onChange={(e) =>
                  updateField("subtitle", e.target.value)
                }
              />
            </div>

            <div>
              <label className={labelClass}>Тривалість (хвилини)</label>

              <input
                className={`${inputClass} tabular-nums`}
                type="number"
                min={1}
                value={excursion.duration}
                onChange={(e) =>
                  updateField("duration", Number(e.target.value))
                }
              />

              <p className="mt-1.5 text-xs tabular-nums text-black/50">
                {Math.floor(excursion.duration / 60)} год.{" "}
                {excursion.duration % 60} хв.
              </p>
            </div>

            <div>
              <label className={labelClass}>Статус</label>
              <div className="relative w-full">
                <select
                  className={`${inputClass} appearance-none pr-9`}
                  value={excursion.status}
                  onChange={(e) => updateField("status", e.target.value)}
                >
                  <option value="draft">Чернетка</option>
                  <option value="published">Опублікована</option>
                </select>

                {/* Стрілочка: змінюй right-2.5 на right-2 або right-3, щоб підігнати позицію */}
                <svg
                  className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-[var(--ink)]/70"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6 8l4 4 4-4" />
                </svg>
              </div>
            </div>

            <div>
              <label className={labelClass}>Обкладинка (URL)</label>

              <input
                className={inputClass}
                placeholder="/uploads/cover.jpg"
                value={excursion.coverImage}
                onChange={(e) =>
                  updateField("coverImage", e.target.value)
                }
              />
            </div>

            <div className="rounded-xl border border-black/10 bg-[var(--paper-l)] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-black/45">
                Маршрут
              </p>

              <p className="mt-1.5 text-3xl font-bold tabular-nums text-[var(--ink)]">
                {excursion.placeIds.length}
              </p>

              <p className="mt-1 text-xs text-black/55">
                місць у маршруті
              </p>
            </div>
          </aside>
        </div>

        {/* ROUTE BUILDER */}
        <section className="space-y-5 rounded-2xl border border-black/10 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-6">
          <div className="flex flex-col gap-4 border-b border-black/10 pb-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                Маршрутизація
              </p>

              <h2 className="mt-1 text-xl font-bold text-[var(--ink)] sm:text-2xl">
                Маршрут екскурсії
              </h2>

              <p className="mt-1.5 max-w-2xl text-sm text-black/60">
                Вибери місця та розташуй їх у порядку відвідування.
                Після цього побудуй пішохідний маршрут.
              </p>
            </div>

            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-black/10 bg-[var(--paper-l)] px-3.5 py-1.5 text-xs font-medium tabular-nums text-black/70 sm:text-sm">
              <span>Вибрано:</span>
              <span className="font-bold text-[var(--ink)]">
                {excursion.placeIds.length}
              </span>
            </div>
          </div>

          {/* SELECTED PLACES */}
          <div className="space-y-2.5">
            {selectedPlaces.length === 0 ? (
              <div className="rounded-xl border border-dashed border-black/15 bg-[var(--paper-l)]/60 p-8 text-center">
                <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 bg-white text-xl font-semibold text-[var(--accent)]">
                  +
                </div>

                <p className="text-sm font-semibold text-[var(--ink)]">
                  Маршрут поки порожній
                </p>

                <p className="mt-1 text-xs text-black/55 sm:text-sm">
                  Додай місця, які хочеш включити до екскурсії.
                </p>
              </div>
            ) : (
              selectedPlaces.map((place, index) => (
                <div
                  key={place.id}
                  className="flex items-center gap-3 rounded-xl border border-black/10 bg-[var(--paper-l)]/60 p-3 transition-colors hover:border-black/20 md:gap-4"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-black/10 bg-white text-xs font-bold tabular-nums text-[var(--ink)]">
                    {String(index + 1).padStart(2, "0")}
                  </div>

                  {place.images?.[0] ? (
                    <img
                      src={place.images[0]}
                      alt={place.title}
                      className="h-12 w-16 shrink-0 rounded-lg border border-black/10 object-cover sm:h-14 sm:w-20"
                    />
                  ) : (
                    <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border border-black/10 bg-white text-black/35 sm:h-14 sm:w-20">
                      <span className="text-lg">⌖</span>
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold text-[var(--ink)] sm:text-base">
                      {place.title}
                    </h3>

                    {place.address && (
                      <p className="mt-0.5 truncate text-xs text-black/55">
                        {place.address}
                      </p>
                    )}

                    <p className="mt-0.5 font-mono text-[11px] tabular-nums text-black/45">
                      {place.lat != null && place.lng != null
                        ? `${place.lat}, ${place.lng}`
                        : "Координати не задані"}
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() => movePlace(index, -1)}
                      disabled={index === 0}
                      title="Перемістити вгору"
                      className="cursor-pointer rounded-lg border border-black/12 bg-white px-2.5 py-1.5 text-xs font-medium text-black/70 transition-colors hover:bg-black/[0.03] hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      ↑
                    </button>

                    <button
                      type="button"
                      onClick={() => movePlace(index, 1)}
                      disabled={index === selectedPlaces.length - 1}
                      title="Перемістити вниз"
                      className="cursor-pointer rounded-lg border border-black/12 bg-white px-2.5 py-1.5 text-xs font-medium text-black/70 transition-colors hover:bg-black/[0.03] hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      ↓
                    </button>

                    <button
                      type="button"
                      onClick={() => togglePlace(place.id)}
                      title="Видалити з маршруту"
                      className="cursor-pointer rounded-lg border border-red-500/25 bg-red-500/[0.05] px-2.5 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-500/10"
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* PLACE SELECTOR */}
          <div className="border-t border-black/10 pt-4">
            <button
              type="button"
              onClick={openPlaceModal}
              className="group flex w-full cursor-pointer items-center justify-between rounded-xl border border-dashed border-black/15 bg-[var(--paper-l)]/60 p-4 transition-colors hover:border-[var(--accent)] hover:bg-[var(--paper-l)]"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 bg-white text-xl font-semibold text-[var(--accent)]">
                  +
                </div>

                <div className="text-left">
                  <p className="text-sm font-semibold text-[var(--ink)]">
                    Вибрати місця маршруту
                  </p>

                  <p className="mt-0.5 text-xs text-black/55 sm:text-sm">
                    Обери місця, які увійдуть до екскурсії
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-medium tabular-nums text-black/70">
                  {excursion.placeIds.length} вибрано
                </span>

                <span className="text-base text-black/45 transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]">
                  →
                </span>
              </div>
            </button>
          </div>

          {/* ROUTE GENERATION */}
          <div className="space-y-4 rounded-xl border border-black/10 bg-[var(--paper-l)]/70 p-4 sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/10 bg-white text-[var(--accent)]">
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                    >
                      <circle cx="6" cy="18" r="2" />
                      <circle cx="18" cy="6" r="2" />
                      <path d="M8 18h3a4 4 0 0 0 4-4V10a4 4 0 0 1 4-4" />
                    </svg>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-[var(--ink)] sm:text-base">
                      Пішохідна маршрутизація
                    </h3>

                    <p className="text-xs text-black/50">
                      OSRM · Walking profile
                    </p>
                  </div>
                </div>

                <p className="mt-2.5 text-sm text-black/60">
                  Розрахунок шляху між вибраними місцями.
                </p>
              </div>

              <button
                type="button"
                onClick={buildWalkingRoute}
                disabled={buildingRoute || excursion.placeIds.length < 2}
                className="cursor-pointer rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {buildingRoute
                  ? "Будуємо маршрут..."
                  : excursion.path
                    ? "Перебудувати маршрут"
                    : "Побудувати маршрут"}
              </button>
            </div>

            {routeError && (
              <div className="rounded-xl border border-red-500/25 bg-red-500/[0.07] px-4 py-3 text-sm text-red-800">
                {routeError}
              </div>
            )}

            {routeMessage && (
              <div className="rounded-xl border border-green-500/25 bg-green-500/[0.07] px-4 py-3 text-sm tabular-nums text-green-800">
                {routeMessage}
              </div>
            )}

            {excursion.path && (
              <div className="space-y-3">
                {isRouteOutdated ? (
                  <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/[0.08] px-4 py-3 text-sm leading-relaxed text-yellow-900">
                    Порядок або склад місць змінився. Перебудуй маршрут перед
                    збереженням, щоб геометрія відповідала новому списку.
                  </div>
                ) : (
                  <div className="rounded-xl border border-black/10 bg-white p-4 sm:p-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <p className="text-xs text-black/50">Відстань</p>
                        <p className="mt-1 text-xl font-bold tabular-nums text-[var(--ink)] sm:text-2xl">
                          {formatDistance(
                            excursion.path.properties.distance
                          )}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-black/50">
                          Орієнтовний час пішки
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums text-[var(--ink)] sm:text-2xl">
                          {formatDuration(
                            excursion.path.properties.duration
                          )}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-black/50">
                          Точок геометрії
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums text-[var(--ink)] sm:text-2xl">
                          {excursion.path.geometry.coordinates.length}
                        </p>
                      </div>
                    </div>

                    {excursion.routeUpdatedAt && (
                      <p className="mt-4 border-t border-black/10 pt-3 text-xs tabular-nums text-black/50">
                        Побудовано:{" "}
                        {new Date(excursion.routeUpdatedAt).toLocaleString(
                          "uk-UA"
                        )}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {!excursion.path && (
              <p className="text-xs leading-relaxed text-black/50">
                Маршрут ще не побудований. Після побудови його геометрія буде
                збережена разом з екскурсією.
              </p>
            )}
          </div>
        </section>

        {/* FOOTER ACTIONS */}
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-black/10 pt-6 pb-8">
          <button
            type="button"
            onClick={clearDraft}
            className="cursor-pointer rounded-xl border border-red-500/25 bg-red-500/[0.05] px-5 py-2.5 text-sm font-medium text-red-700 transition-colors hover:bg-red-500/10"
          >
            Очистити чернетку
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="cursor-pointer rounded-xl bg-[var(--accent)] px-6 py-2.5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving
              ? "Збереження..."
              : excursion.id
                ? "Оновити екскурсію"
                : "Створити екскурсію"}
          </button>
        </div>
      </div>

      {/* PLACE SELECTION MODAL */}
      {isPlaceModalOpen && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px] sm:p-6"
          onClick={() => setIsPlaceModalOpen(false)}
        >
          <div
            className="relative flex w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-black/12 bg-[var(--paper-l)] shadow-xl"
            style={{ height: "min(850px, 90vh)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="border-b border-black/10 bg-white p-5 md:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                    Маршрутизація
                  </p>

                  <h2 className="mt-1 text-xl font-bold text-[var(--ink)] sm:text-2xl">
                    Вибір місць
                  </h2>

                  <p className="mt-1 text-sm text-black/60">
                    Вибери місця для майбутнього маршруту
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsPlaceModalOpen(false)}
                  aria-label="Закрити"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-black/10 bg-[var(--paper-l)] text-lg text-black/60 transition-colors hover:bg-black/[0.04] hover:text-[var(--ink)]"
                >
                  ×
                </button>
              </div>

              <div className="relative mt-4">
                <svg
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-black/40"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m16 16 4 4" />
                </svg>

                <input
                  autoFocus
                  type="text"
                  value={placeSearch}
                  onChange={(e) => setPlaceSearch(e.target.value)}
                  placeholder="Пошук місця..."
                  className="w-full rounded-xl border border-black/12 bg-[var(--paper-l)]/70 py-2.5 pl-10 pr-4 text-sm text-[var(--ink)] outline-none transition-colors placeholder:text-black/40 focus:border-[var(--accent)] focus:bg-white"
                />
              </div>

              <div className="mt-3.5 flex items-center justify-between text-xs tabular-nums sm:text-sm">
                <span className="text-black/55">
                  Доступно місць: {filteredPlaces.length}
                </span>

                <span className="font-medium text-[var(--ink)]">
                  Вибрано:{" "}
                  <span className="font-bold text-[var(--accent)]">
                    {tempPlaceIds.length}
                  </span>
                </span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-[var(--paper-l)] p-5 md:p-6">
              {placesLoading ? (
                <div className="flex h-full items-center justify-center text-sm text-black/55">
                  Завантаження місць...
                </div>
              ) : filteredPlaces.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-black/55">
                  Місць не знайдено
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {filteredPlaces.map((place) => {
                    const selected = tempPlaceIds.includes(place.id);

                    return (
                      <button
                        key={place.id}
                        type="button"
                        onClick={() => toggleTempPlace(place.id)}
                        aria-pressed={selected}
                        className={`group relative aspect-square cursor-pointer overflow-hidden rounded-2xl border bg-white transition-all duration-150 ${
                          selected
                            ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/25"
                            : "border-black/10 hover:border-black/25"
                        }`}
                      >
                        {place.images?.[0] ? (
                          <img
                            src={place.images[0]}
                            alt={place.title}
                            className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center bg-[var(--paper-r)]">
                            <svg
                              className="h-9 w-9 text-black/25"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.2"
                            >
                              <rect x="3" y="3" width="18" height="18" rx="2" />
                              <circle cx="8.5" cy="8.5" r="1.5" />
                              <path d="m21 15-5-5L5 21" />
                            </svg>
                          </div>
                        )}

                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/5" />

                        <div className="absolute inset-x-0 bottom-0 p-3 text-left">
                          <p className="line-clamp-2 text-xs font-semibold leading-snug text-white sm:text-sm">
                            {place.title}
                          </p>
                        </div>

                        <div
                          className={`absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full border transition ${
                            selected
                              ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                              : "border-white/70 bg-black/35 text-transparent"
                          }`}
                        >
                          {selected && (
                            <svg
                              className="h-3.5 w-3.5"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="3"
                            >
                              <path d="m5 12 4 4L19 6" />
                            </svg>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3 border-t border-black/10 bg-white p-4 md:flex-row md:items-center md:justify-between md:px-6">
              <div>
                <p className="text-sm font-semibold tabular-nums text-[var(--ink)]">
                  {tempPlaceIds.length} місць вибрано
                </p>

                <p className="mt-0.5 text-xs text-black/50">
                  Порядок відвідування можна змінити після підтвердження
                </p>
              </div>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsPlaceModalOpen(false)}
                  className="cursor-pointer rounded-xl border border-black/12 bg-[var(--paper-l)] px-4 py-2 text-sm font-medium text-black/75 transition-colors hover:bg-black/[0.04]"
                >
                  Скасувати
                </button>

                <button
                  type="button"
                  onClick={confirmPlaceSelection}
                  className="cursor-pointer rounded-xl bg-[var(--accent)] px-5 py-2 text-sm font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:brightness-110"
                >
                  Підтвердити вибір
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        .excursion-admin * {
          scrollbar-width: thin;
          scrollbar-color: rgba(0, 0, 0, 0.2) transparent;
        }

        .excursion-admin *::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }

        .excursion-admin *::-webkit-scrollbar-thumb {
          background: rgba(0, 0, 0, 0.2);
          border-radius: 9999px;
        }

        .excursion-admin button {
          -webkit-tap-highlight-color: transparent;
        }
      `}</style>
    </div>
  );
}