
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
  "w-full rounded-xl border border-white/10 bg-[#191c21] px-4 py-3 text-[#ede8dc] outline-none transition placeholder:text-[#686d76] focus:border-[#C94B35]";

const labelClass = "mb-2 block text-sm font-medium text-[#a5a7ad]";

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
    <div className="excursion-admin min-h-screen px-5 py-10 text-[#ede8dc] md:px-10">
      <div className="mx-auto max-w-7xl space-y-8">

        {/* HEADER */}
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-[#C94B35]">
              Administration / Excursions
            </p>

            <h1 className="text-4xl font-semibold tracking-tight text-[#ede8dc] md:text-5xl">
              {excursion.id ? "Редагування екскурсії" : "Нова екскурсія"}
            </h1>

            <p className="mt-3 text-sm text-[#92959c]">
              Створення туристичного маршруту містом
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => router.push("/admin/excursions")}
              className="rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3 text-sm text-[#c6c5c0] transition hover:bg-white/[0.07]"
            >
              До списку
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="rounded-xl bg-[#C94B35] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#dc5b43] disabled:opacity-50"
            >
              {saving
                ? "Збереження..."
                : excursion.id
                  ? "Зберегти зміни"
                  : "Створити екскурсію"}
            </button>
          </div>
        </div>

        {/* COVER */}
        <section className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#202329]">
          <div className="relative flex min-h-[320px] items-center justify-center md:min-h-[420px]">
            {excursion.coverImage ? (
              <img
                src={excursion.coverImage}
                alt={excursion.title}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-white/25">
                <svg
                  width="64"
                  height="64"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                >
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <path d="m21 15-5-5L5 21" />
                </svg>
                <span className="text-sm">Обкладинка екскурсії</span>
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/20" />

            <div className="relative z-10 max-w-3xl px-5 text-center">
              <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.4em] text-white/60">
                Cherkasy Tourism
              </p>

              <h2 className="text-4xl font-semibold tracking-tight text-white md:text-7xl">
                {excursion.title || "Назва екскурсії"}
              </h2>

              <p className="mt-4 text-sm text-white/70 md:text-base">
                {excursion.subtitle || "Підзаголовок"}
              </p>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="absolute right-4 top-4 z-20 rounded-xl border border-white/20 bg-black/40 px-4 py-3 text-sm text-white backdrop-blur-md transition hover:bg-black/65 disabled:opacity-50"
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
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className="space-y-6 rounded-3xl border border-white/[0.08] bg-[#202329] p-6 lg:col-span-2 md:p-8">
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

              <div className="flex items-center gap-2">
                <span className="shrink-0 text-xs text-[#777c85]">
                  /excursions/
                </span>

                <input
                  className={inputClass}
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
                className={`${inputClass} min-h-[320px] resize-y leading-relaxed`}
                placeholder="Розкажіть про маршрут, його особливості та цікаві місця..."
                value={excursion.description}
                onChange={(e) =>
                  updateField("description", e.target.value)
                }
              />
            </div>
          </section>

          {/* SIDEBAR */}
          <aside className="space-y-6 rounded-3xl border border-white/[0.08] bg-[#202329] p-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#C94B35]">
                Settings
              </p>
              <h3 className="mt-2 text-xl font-semibold text-[#ede8dc]">
                Параметри
              </h3>
            </div>

            <div>
              <label className={labelClass}>Підзаголовок</label>

              <textarea
                className={`${inputClass} min-h-[100px] resize-y`}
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
                className={inputClass}
                type="number"
                min={1}
                value={excursion.duration}
                onChange={(e) =>
                  updateField("duration", Number(e.target.value))
                }
              />

              <p className="mt-2 text-xs text-[#777c85]">
                {Math.floor(excursion.duration / 60)} год.{" "}
                {excursion.duration % 60} хв.
              </p>
            </div>

            <div>
              <label className={labelClass}>Статус</label>

              <select
                className={inputClass}
                value={excursion.status}
                onChange={(e) =>
                  updateField("status", e.target.value)
                }
              >
                <option value="draft">Чернетка</option>
                <option value="published">Опублікована</option>
              </select>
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

            <div className="rounded-2xl border border-[#C94B35]/20 bg-[#C94B35]/[0.07] p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#d77a68]">
                Маршрут
              </p>

              <p className="mt-3 text-4xl font-semibold text-[#ede8dc]">
                {excursion.placeIds.length}
              </p>

              <p className="mt-1 text-sm text-[#92959c]">
                місць у маршруті
              </p>
            </div>
          </aside>
        </div>

        {/* ROUTE BUILDER */}
        <section className="space-y-6 rounded-3xl border border-white/[0.08] bg-[#202329] p-6 md:p-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#C94B35]">
                Route builder
              </p>

              <h2 className="mt-2 text-2xl font-semibold text-[#ede8dc]">
                Маршрут екскурсії
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#92959c]">
                Вибери місця та розташуй їх у порядку відвідування.
                Після цього побудуй пішохідний маршрут.
              </p>
            </div>

            <div className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-[#c6c5c0]">
              Вибрано:{" "}
              <span className="font-semibold text-[#ede8dc]">
                {excursion.placeIds.length}
              </span>
            </div>
          </div>

          {/* SELECTED PLACES */}
          <div className="space-y-3">
            {selectedPlaces.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-10 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.05] text-2xl text-[#C94B35]">
                  +
                </div>

                <p className="font-medium text-[#c6c5c0]">
                  Маршрут поки порожній
                </p>

                <p className="mt-1 text-sm text-[#777c85]">
                  Додай місця, які хочеш включити до екскурсії.
                </p>
              </div>
            ) : (
              selectedPlaces.map((place, index) => (
                <div
                  key={place.id}
                  className="group flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-[#252930] p-3 transition hover:border-white/[0.14] md:gap-4 md:p-4"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#C94B35]/15 text-sm font-semibold text-[#e17b68]">
                    {String(index + 1).padStart(2, "0")}
                  </div>

                  {place.images?.[0] ? (
                    <img
                      src={place.images[0]}
                      alt={place.title}
                      className="h-14 w-20 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-xl bg-white/[0.04] text-[#555b64]">
                      <span className="text-xl">⌖</span>
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold text-[#ede8dc] md:text-base">
                      {place.title}
                    </h3>

                    {place.address && (
                      <p className="mt-1 truncate text-xs text-[#92959c]">
                        {place.address}
                      </p>
                    )}

                    <p className="mt-1 text-[11px] text-[#6f7580]">
                      {place.lat != null && place.lng != null
                        ? `${place.lat}, ${place.lng}`
                        : "Координати не задані"}
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => movePlace(index, -1)}
                      disabled={index === 0}
                      title="Перемістити вгору"
                      className="rounded-lg border border-white/10 px-3 py-2 text-[#c6c5c0] transition hover:bg-white/[0.07] disabled:opacity-20"
                    >
                      ↑
                    </button>

                    <button
                      type="button"
                      onClick={() => movePlace(index, 1)}
                      disabled={index === selectedPlaces.length - 1}
                      title="Перемістити вниз"
                      className="rounded-lg border border-white/10 px-3 py-2 text-[#c6c5c0] transition hover:bg-white/[0.07] disabled:opacity-20"
                    >
                      ↓
                    </button>

                    <button
                      type="button"
                      onClick={() => togglePlace(place.id)}
                      title="Видалити з маршруту"
                      className="rounded-lg border border-red-500/15 px-3 py-2 text-red-400 transition hover:bg-red-500/10"
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* PLACE SELECTOR */}
          <div className="border-t border-white/[0.08] pt-6">
            <button
              type="button"
              onClick={openPlaceModal}
              className="group flex w-full items-center justify-between rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-5 transition hover:border-[#C94B35]/50 hover:bg-[#C94B35]/[0.04]"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#C94B35]/15 text-2xl text-[#d96c57]">
                  +
                </div>

                <div className="text-left">
                  <p className="font-semibold text-[#ede8dc]">
                    Вибрати місця маршруту
                  </p>

                  <p className="mt-1 text-sm text-[#92959c]">
                    Обери місця, які увійдуть до екскурсії
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-[#c6c5c0]">
                  {excursion.placeIds.length} вибрано
                </span>

                <span className="text-xl text-[#92959c] transition group-hover:translate-x-1 group-hover:text-[#C94B35]">
                  →
                </span>
              </div>
            </button>
          </div>

          {/* ROUTE GENERATION */}
          <div className="space-y-4 rounded-2xl border border-white/[0.07] bg-[#191c21] p-5 md:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C94B35]/15 text-[#d96c57]">
                    <svg
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    >
                      <circle cx="6" cy="18" r="2" />
                      <circle cx="18" cy="6" r="2" />
                      <path d="M8 18h3a4 4 0 0 0 4-4V10a4 4 0 0 1 4-4" />
                    </svg>
                  </div>

                  <div>
                    <h3 className="font-semibold text-[#ede8dc]">
                      Пішохідна маршрутизація
                    </h3>

                    <p className="mt-1 text-xs text-[#777c85]">
                      OSRM · Walking profile
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-sm text-[#92959c]">
                  Розрахунок шляху між вибраними місцями.
                </p>
              </div>

              <button
                type="button"
                onClick={buildWalkingRoute}
                disabled={buildingRoute || excursion.placeIds.length < 2}
                className="rounded-xl bg-[#C94B35] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#dc5b43] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {buildingRoute
                  ? "Будуємо маршрут..."
                  : excursion.path
                    ? "Перебудувати маршрут"
                    : "Побудувати маршрут"}
              </button>
            </div>

            {routeError && (
              <div className="rounded-xl border border-red-500/20 bg-red-500/[0.07] p-4 text-sm text-red-300">
                {routeError}
              </div>
            )}

            {routeMessage && (
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-4 text-sm text-emerald-300">
                {routeMessage}
              </div>
            )}

            {excursion.path && (
              <div className="space-y-3">
                {isRouteOutdated ? (
                  <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.07] p-4 text-sm leading-relaxed text-amber-200">
                    Порядок або склад місць змінився. Перебудуй маршрут перед
                    збереженням, щоб геометрія відповідала новому списку.
                  </div>
                ) : (
                  <div className="rounded-2xl border border-white/[0.07] bg-[#252930] p-5">
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                      <div>
                        <p className="text-xs text-[#92959c]">Відстань</p>
                        <p className="mt-2 text-2xl font-semibold text-[#ede8dc]">
                          {formatDistance(
                            excursion.path.properties.distance
                          )}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-[#92959c]">
                          Орієнтовний час пішки
                        </p>
                        <p className="mt-2 text-2xl font-semibold text-[#ede8dc]">
                          {formatDuration(
                            excursion.path.properties.duration
                          )}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-[#92959c]">
                          Точок геометрії
                        </p>
                        <p className="mt-2 text-2xl font-semibold text-[#ede8dc]">
                          {excursion.path.geometry.coordinates.length}
                        </p>
                      </div>
                    </div>

                    {excursion.routeUpdatedAt && (
                      <p className="mt-5 border-t border-white/[0.07] pt-4 text-xs text-[#777c85]">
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
              <p className="text-xs leading-relaxed text-[#777c85]">
                Маршрут ще не побудований. Після побудови його геометрія буде
                збережена разом з екскурсією.
              </p>
            )}
          </div>
        </section>

        {/* FOOTER ACTIONS */}
        <div className="flex flex-wrap justify-center gap-3 border-t border-white/[0.08] pt-8 pb-10">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="rounded-xl bg-[#C94B35] px-10 py-4 text-sm font-semibold text-white transition hover:bg-[#dc5b43] disabled:opacity-50"
          >
            {saving
              ? "Збереження..."
              : excursion.id
                ? "Оновити екскурсію"
                : "Створити екскурсію"}
          </button>

          <button
            type="button"
            onClick={clearDraft}
            className="rounded-xl border border-red-500/20 bg-red-500/[0.05] px-8 py-4 text-sm text-red-400 transition hover:bg-red-500/[0.12]"
          >
            Очистити чернетку
          </button>
        </div>
      </div>

      {/* PLACE SELECTION MODAL */}
      {isPlaceModalOpen && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => setIsPlaceModalOpen(false)}
        >
          <div
            className="relative flex w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#202329] shadow-2xl"
            style={{ height: "min(850px, 90vh)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="border-b border-white/[0.08] bg-[#202329] p-6 md:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#C94B35]">
                    Route builder
                  </p>

                  <h2 className="mt-2 text-2xl font-semibold text-[#ede8dc] md:text-3xl">
                    Вибір місць
                  </h2>

                  <p className="mt-2 text-sm text-[#92959c]">
                    Вибери місця для майбутнього маршруту
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsPlaceModalOpen(false)}
                  aria-label="Закрити"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 text-xl text-[#92959c] transition hover:bg-white/[0.07] hover:text-white"
                >
                  ×
                </button>
              </div>

              <div className="relative mt-6">
                <svg
                  className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#777c85]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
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
                  className="w-full rounded-xl border border-white/10 bg-[#191c21] py-4 pl-12 pr-4 text-[#ede8dc] outline-none transition placeholder:text-[#686d76] focus:border-[#C94B35]"
                />
              </div>

              <div className="mt-4 flex items-center justify-between">
                <span className="text-sm text-[#92959c]">
                  Доступно місць: {filteredPlaces.length}
                </span>

                <span className="text-sm text-[#ede8dc]">
                  Вибрано:{" "}
                  <span className="font-semibold text-[#d96c57]">
                    {tempPlaceIds.length}
                  </span>
                </span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-[#191c21] p-6 md:p-8">
              {placesLoading ? (
                <div className="flex h-full items-center justify-center text-sm text-[#92959c]">
                  Завантаження місць...
                </div>
              ) : filteredPlaces.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-[#92959c]">
                  Місць не знайдено
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {filteredPlaces.map((place) => {
                    const selected = tempPlaceIds.includes(place.id);

                    return (
                      <button
                        key={place.id}
                        type="button"
                        onClick={() => toggleTempPlace(place.id)}
                        aria-pressed={selected}
                        className={`group relative aspect-square overflow-hidden rounded-2xl border transition-all duration-200 ${
                          selected
                            ? "border-[#C94B35] ring-2 ring-[#C94B35]/30"
                            : "border-white/10 hover:border-white/30"
                        }`}
                      >
                        {place.images?.[0] ? (
                          <img
                            src={place.images[0]}
                            alt={place.title}
                            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center bg-[#252930]">
                            <svg
                              className="h-10 w-10 text-white/20"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1"
                            >
                              <rect x="3" y="3" width="18" height="18" rx="2" />
                              <circle cx="8.5" cy="8.5" r="1.5" />
                              <path d="m21 15-5-5L5 21" />
                            </svg>
                          </div>
                        )}

                        <div
                          className={`absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/10 transition ${
                            selected
                              ? "from-black/95"
                              : "group-hover:from-black/95"
                          }`}
                        />

                        <div className="absolute inset-x-0 bottom-0 p-3 text-left">
                          <p className="line-clamp-2 text-sm font-medium leading-snug text-white md:text-base">
                            {place.title}
                          </p>
                        </div>

                        <div
                          className={`absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full border transition ${
                            selected
                              ? "border-[#C94B35] bg-[#C94B35] text-white"
                              : "border-white/50 bg-black/30 text-transparent"
                          }`}
                        >
                          {selected && (
                            <svg
                              className="h-4 w-4"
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

            <div className="flex flex-col gap-4 border-t border-white/[0.08] bg-[#202329] p-5 md:flex-row md:items-center md:justify-between md:px-8">
              <div>
                <p className="text-sm font-semibold text-[#ede8dc]">
                  {tempPlaceIds.length} місць вибрано
                </p>

                <p className="mt-1 text-xs text-[#777c85]">
                  Порядок відвідування можна змінити після підтвердження
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsPlaceModalOpen(false)}
                  className="rounded-xl border border-white/10 px-5 py-3 text-sm text-[#c6c5c0] transition hover:bg-white/[0.06]"
                >
                  Скасувати
                </button>

                <button
                  type="button"
                  onClick={confirmPlaceSelection}
                  className="rounded-xl bg-[#C94B35] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#dc5b43]"
                >
                  Підтвердити вибір
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        .excursion-admin {
          --admin-bg: #17191d;
          --admin-panel: #202329;
          --admin-panel-soft: #252930;
          --admin-border: rgba(237, 232, 220, 0.09);
          --admin-text: #ede8dc;
          --admin-muted: #92959c;
          --admin-accent: #c94b35;

          background:
            radial-gradient(
              ellipse at 50% 0%,
              rgba(201, 75, 53, 0.055),
              transparent 48%
            ),
            var(--admin-bg);
        }

        .excursion-admin * {
          scrollbar-width: thin;
          scrollbar-color: #454950 transparent;
        }

        .excursion-admin *::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }

        .excursion-admin *::-webkit-scrollbar-thumb {
          background: #454950;
          border-radius: 10px;
        }

        .excursion-admin input:focus,
        .excursion-admin textarea:focus,
        .excursion-admin select:focus {
          box-shadow: 0 0 0 3px rgba(201, 75, 53, 0.09);
        }

        .excursion-admin button {
          -webkit-tap-highlight-color: transparent;
        }

        @media (max-width: 640px) {
          .excursion-admin {
            padding-left: 14px;
            padding-right: 14px;
          }
        }
      `}</style>
    </div>
  );
}
