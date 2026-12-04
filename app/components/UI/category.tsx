"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Clock3,
  Compass,
  MapPin,
  Route,
  Repeat,
  Footprints,
} from "lucide-react";
import Map from "@/app/components/UI/map";

/* =========================================
   TYPES
========================================= */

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

type Excursion = {
  id: number;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string;
  duration: number;
  placeIds: number[];
  coverImage: string | null;
  status: string;
  path: RouteFeature | null;
  isLoop: boolean;
  routeUpdatedAt: string | null;
};

type Place = {
  id: number;
  title: string;
  lat: number | null;
  lng: number | null;
};

type RouteColor = {
  main: string;
  light: string;
  dark: string;
};

/* =========================================
   COLORS
========================================= */

const ROUTE_COLORS: RouteColor[] = [
  { main: "#C94B35", light: "#FBEAE6", dark: "#963522" },
  { main: "#367B72", light: "#E5F2EF", dark: "#245B54" },
  { main: "#5274A5", light: "#E9EFF8", dark: "#36547F" },
  { main: "#B18A43", light: "#F7F0E1", dark: "#82632E" },
  { main: "#8A6AA5", light: "#F1EAF6", dark: "#654C7D" },
  { main: "#B76D85", light: "#F8EAF0", dark: "#8E4C63" },
];

const MAX_ROUTES = 4;

/* =========================================
   HELPERS
========================================= */

function formatDuration(minutes: number) {
  if (!minutes) return "Не вказано";

  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;

  if (hours === 0) return `${remaining} хв`;
  if (remaining === 0) return `${hours} год`;

  return `${hours} год ${remaining} хв`;
}

function formatDistance(meters: number) {
  if (!Number.isFinite(meters)) return "—";

  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1)} км`;
  }

  return `${Math.round(meters)} м`;
}

function isValidRoute(value: unknown): value is RouteFeature {
  if (!value || typeof value !== "object") return false;

  const route = value as RouteFeature;

  return (
    route.type === "Feature" &&
    route.geometry?.type === "LineString" &&
    Array.isArray(route.geometry.coordinates) &&
    route.geometry.coordinates.length >= 2
  );
}

/* =========================================
   COMPONENT
========================================= */

export function CategoriesSection({ number = "04" }: { number?: string }) {
  const [excursions, setExcursions] = useState<Excursion[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [places, setPlaces] = useState<Place[]>([]);

  const [loadingExcursions, setLoadingExcursions] = useState(true);
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeExcursion = useMemo(
    () => excursions.find((item) => item.id === activeId) ?? null,
    [excursions, activeId]
  );

  const activeIndex = excursions.findIndex((item) => item.id === activeId);

  const activeColor =
    ROUTE_COLORS[Math.max(activeIndex, 0) % ROUTE_COLORS.length];

  /* =========================================
     LOAD EXCURSIONS
  ========================================= */

  useEffect(() => {
    const controller = new AbortController();

    async function loadExcursions() {
      try {
        setLoadingExcursions(true);
        setError(null);

        const response = await fetch("/api/excursions", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Не вдалося завантажити екскурсії");
        }

        const data = await response.json();

        if (!Array.isArray(data.excursions)) {
          throw new Error("Некоректний формат відповіді API");
        }

        const published: Excursion[] = data.excursions
          .filter((item: Excursion) => item.status === "published")
          .map((item: Excursion) => ({
            ...item,
            placeIds: Array.isArray(item.placeIds)
              ? item.placeIds.map(Number)
              : [],
            path: isValidRoute(item.path) ? item.path : null,
            isLoop: Boolean(item.isLoop),
          }));

        if (controller.signal.aborted) return;

        setExcursions(published);

        if (published.length > 0) {
          setActiveId(published[0].id);
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        console.error(err);
        setError("Не вдалося завантажити екскурсії.");
      } finally {
        if (!controller.signal.aborted) {
          setLoadingExcursions(false);
        }
      }
    }

    loadExcursions();

    return () => controller.abort();
  }, []);

  /* =========================================
     LOAD PLACES
  ========================================= */

  useEffect(() => {
    if (!activeExcursion) {
      setPlaces([]);
      return;
    }

    const controller = new AbortController();
    const placeIds = activeExcursion.placeIds;

    async function loadPlaces() {
      try {
        setLoadingPlaces(true);
        setPlaces([]);

        const loadedPlaces = await Promise.all(
          placeIds.map(async (id) => {
            const response = await fetch(`/api/places/${id}`, {
              cache: "no-store",
              signal: controller.signal,
            });

            if (!response.ok) return null;

            const place = await response.json();
            return place?.id ? (place as Place) : null;
          })
        );

        if (controller.signal.aborted) return;

        setPlaces(
          loadedPlaces.filter((place): place is Place => Boolean(place))
        );
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        console.error("Помилка завантаження локацій:", err);
      } finally {
        if (!controller.signal.aborted) {
          setLoadingPlaces(false);
        }
      }
    }

    loadPlaces();

    return () => controller.abort();
  }, [activeExcursion]);

  /* =========================================
     MAP DATA
  ========================================= */

  const routePoints = useMemo(() => {
    return places
      .filter(
        (place) =>
          place.lat != null &&
          place.lng != null &&
          Number.isFinite(Number(place.lat)) &&
          Number.isFinite(Number(place.lng))
      )
      .map((place) => ({
        id: place.id,
        lat: Number(place.lat),
        lng: Number(place.lng),
        title: place.title,
      }));
  }, [places]);

  const routeCoordinates = isValidRoute(activeExcursion?.path)
    ? activeExcursion.path.geometry.coordinates
    : [];

  /* =========================================
     SELECT ROUTE
  ========================================= */

  function handleRouteClick(excursion: Excursion) {
    if (excursion.id === activeId) {
      window.location.href = `/site/Excursions/${excursion.slug}`;
      return;
    }

    setActiveId(excursion.id);
  }

  /* =========================================
     RENDER
  ========================================= */

  return (
    // Блок на всю ширину
    <section className="relative isolate w-full overflow-hidden py-20">
      <motion.div
        aria-hidden
        initial={false}
        animate={{ backgroundColor: activeColor.light }}
        transition={{ duration: 0.8 }}
        className="pointer-events-none absolute inset-0 -z-10"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_bottom,black_10%,transparent_70%)]"
      >
        <motion.div
          initial={false}
          animate={{ backgroundColor: activeColor.main }}
          transition={{ duration: 0.8 }}
          className="size-full opacity-25 [mask-image:linear-gradient(to_right,black_1px,transparent_1px),linear-gradient(to_bottom,black_1px,transparent_1px)] [mask-size:40px_40px] [mask-position:bottom]"
        />
      </div>

      {/* Градієнт тільки зверху: плавний вхід зі світлого блоку */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-[#f7f4ed] to-transparent"
      />

      <motion.div
        aria-hidden
        animate={{ backgroundColor: activeColor.main }}
        transition={{ duration: 0.8 }}
        className="pointer-events-none absolute -left-40 -top-40 h-[480px]  rounded-full opacity-[0.12] blur-[120px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:radial-gradient(#00000014_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_70%)]"
      />

      <div className="relative mx-auto  px-5 sm:px-8 lg:px-12">
        <p
          className="mb-6 text-sm font-bold uppercase tracking-[0.2em]"
          style={{ color: "oklch(0.55 0.19 25)" }}
        >
          {number} / Екскурсійні маршрути
        </p>

        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
          {/* LEFT: TEXT + BUTTON */}

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            {/* <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-black/5 bg-white/80 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#C94B35] shadow-sm backdrop-blur">
              <Compass size={14} />
              Екскурсії Черкасами
            </span> */}

            <h2 className="max-w-[520px] text-3xl font-extrabold leading-[1.08] tracking-tight text-[#1F2633] sm:text-4xl lg:text-[44px]">
              Вибери свій{" "}
              <span className="relative inline-block">
                <span
                  className="bg-clip-text text-transparent transition-all duration-700"
                  style={{
                    backgroundImage: `linear-gradient(90deg, ${activeColor.main}, ${activeColor.dark})`,
                  }}
                >
                  маршрут
                </span>
                <svg
                  aria-hidden
                  viewBox="0 0 200 12"
                  preserveAspectRatio="none"
                  className="absolute -bottom-1.5 left-0 h-2 w-full"
                >
                  <path
                    d="M2 8 Q 50 0, 100 6 T 198 4"
                    fill="none"
                    stroke={activeColor.main}
                    strokeWidth="3"
                    strokeLinecap="round"
                    opacity="0.5"
                  />
                </svg>
              </span>{" "}
              містом
            </h2>

            <p className="mt-4 max-w-[440px] text-sm leading-6 text-[#6B7280] sm:text-base sm:leading-7">
              Відкрий для себе Черкаси по-новому. Обери маршрут та
              переглянь його на карті.
            </p>

            <motion.a
              href="/site/Excursions"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              className="group mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[#1F2633] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#1F2633]/20 transition-colors hover:bg-[#C94B35]"
            >
              Дізнатись більше маршрутів
              <ArrowUpRight
                size={17}
                className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </motion.a>
          </motion.div>

          {/* RIGHT: MAP + ROUTES */}

          <div className="min-w-0">
            {/* LOADING */}

            {loadingExcursions && (
              <div className="space-y-2">
                <div className="h-[300px] animate-pulse rounded-[22px] bg-black/5 lg:h-[380px]" />
                <div className="grid grid-cols-2 gap-2">
                  {[1, 2, 3, 4].map((item) => (
                    <div
                      key={item}
                      className="h-[52px] animate-pulse rounded-xl bg-black/5"
                    />
                  ))}
                </div>
              </div>
            )}

            {/* ERROR */}

            {!loadingExcursions && error && (
              <div className="rounded-2xl bg-black/5 p-10 text-center text-[#6B7280]">
                {error}
              </div>
            )}

            {/* EMPTY */}

            {!loadingExcursions && !error && excursions.length === 0 && (
              <div className="rounded-2xl bg-black/5 p-10 text-center text-[#6B7280]">
                Наразі немає опублікованих екскурсій.
              </div>
            )}

            {/* MAIN CONTENT */}

            {!loadingExcursions && excursions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.55 }}
                className="rounded-[26px] bg-white p-1.5 shadow-[0_16px_44px_-18px_rgba(31,38,51,0.28)] ring-1 ring-black/5"
              >
                {/* MAP */}

                <div className="relative h-[300px] overflow-hidden rounded-[20px] bg-black/5 sm:h-[340px] lg:h-[380px]">
                  <AnimatePresence mode="wait">
                    {activeExcursion && (
                      <motion.div
                        key={activeExcursion.id}
                        initial={{ opacity: 0, scale: 1.02 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.35 }}
                        className="absolute inset-0"
                      >
                        {routePoints.length > 0 && (
                          <Map
                            key={`map-${activeExcursion.id}`}
                            id={`map-excursion-${activeExcursion.id}`}
                            points={routePoints}
                            routeCoordinates={routeCoordinates}
                            isLoop={activeExcursion.isLoop}
                          />
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* MAP LABEL */}

                  <div className="absolute left-2 top-2 z-[500] flex items-center gap-2 rounded-xl bg-white/90 py-1.5 pl-1.5 pr-3 shadow-md ring-1 ring-black/5 backdrop-blur-md">
                    <motion.span
                      animate={{ backgroundColor: activeColor.main }}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-white"
                    >
                      <MapPin size={14} />
                    </motion.span>

                    <p className="max-w-[200px] truncate text-xs font-bold text-[#1F2633]">
                      {activeExcursion?.title}
                    </p>
                  </div>

                  {/* LOADING PLACES */}

                  {loadingPlaces && (
                    <div className="absolute inset-0 z-[600] flex items-center justify-center bg-white/50 backdrop-blur-[3px]">
                      <div className="flex items-center gap-2.5 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#1F2633] shadow-xl">
                        <span
                          className="h-3.5 w-3.5 animate-spin rounded-full border-2"
                          style={{
                            borderColor: activeColor.main,
                            borderTopColor: "transparent",
                          }}
                        />
                        Завантаження маршруту...
                      </div>
                    </div>
                  )}

                  {/* NO POINTS */}

                  {!loadingPlaces && routePoints.length === 0 && (
                    <div className="absolute inset-0 z-[400] flex items-center justify-center p-6 text-center">
                      <div className="rounded-2xl bg-white/95 p-6 shadow-xl">
                        <MapPin
                          size={26}
                          className="mx-auto mb-2 text-gray-400"
                        />

                        <p className="text-sm font-semibold text-[#1F2633]">
                          Для цього маршруту ще немає координат локацій
                        </p>
                      </div>
                    </div>
                  )}

                  {/* MAP INFO */}

                  <div className="absolute bottom-2 left-2 right-2 z-[500] flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-bold text-[#1F2633] shadow-md ring-1 ring-black/5 backdrop-blur-md">
                      <MapPin size={12} style={{ color: activeColor.main }} />
                      {routePoints.length} локацій
                    </span>

                    {activeExcursion?.path && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-bold text-[#1F2633] shadow-md ring-1 ring-black/5 backdrop-blur-md">
                        <Route size={12} style={{ color: activeColor.main }} />
                        {formatDistance(activeExcursion.path.properties.distance)}
                      </span>
                    )}

                    {activeExcursion && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-bold text-[#1F2633] shadow-md ring-1 ring-black/5 backdrop-blur-md">
                        <Clock3 size={12} style={{ color: activeColor.main }} />
                        {formatDuration(activeExcursion.duration)}
                      </span>
                    )}

                    <motion.span
                      animate={{ backgroundColor: activeColor.main }}
                      className="ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold text-white shadow-md"
                    >
                      {activeExcursion?.isLoop ? (
                        <Repeat size={12} />
                      ) : (
                        <Footprints size={12} />
                      )}
                      {activeExcursion?.isLoop ? "Кільцевий" : "Пішохідний"}
                    </motion.span>
                  </div>
                </div>

                {/* ROUTE TABS */}

                <div className="grid grid-cols-2 gap-1.5 pt-1.5 sm:grid-cols-4">
                  {excursions.slice(0, MAX_ROUTES).map((excursion, index) => {
                    const isActive = excursion.id === activeId;
                    const color = ROUTE_COLORS[index % ROUTE_COLORS.length];

                    return (
                      <motion.button
                        key={excursion.id}
                        type="button"
                        onClick={() => handleRouteClick(excursion)}
                        whileTap={{ scale: 0.98 }}
                        className="group relative flex items-center gap-2 overflow-hidden rounded-xl px-2 py-2 text-left outline-none ring-1 transition-colors focus-visible:ring-2"
                        style={{
                          backgroundColor: isActive ? color.light : "transparent",
                          ["--tw-ring-color" as string]: isActive
                            ? `${color.main}66`
                            : "rgba(0,0,0,0.06)",
                        }}
                      >
                        <motion.span
                          animate={{
                            backgroundColor: isActive ? color.main : color.light,
                            color: isActive ? "#FFFFFF" : color.dark,
                          }}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-extrabold"
                        >
                          {String(index + 1).padStart(2, "0")}
                        </motion.span>

                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-bold text-[#1F2633]">
                            {excursion.title}
                          </span>
                          <span className="block text-[10px] font-medium text-[#858B95]">
                            {formatDuration(excursion.duration)}
                          </span>
                        </span>

                        <ArrowUpRight
                          size={14}
                          className="shrink-0 transition-opacity"
                          style={{
                            color: color.main,
                            opacity: isActive ? 1 : 0,
                          }}
                        />
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default CategoriesSection;