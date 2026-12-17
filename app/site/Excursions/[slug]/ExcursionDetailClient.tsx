"use client";

import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useParams, notFound } from "next/navigation";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  Clock3,
  MapPin,
  Camera,
  Compass,
  Lightbulb,
  X,
  Bookmark,
  Route,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

const Map = dynamic(() => import("../../../components/UI/map"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-slate-100 text-sm text-slate-500">
      Завантаження карти...
    </div>
  ),
});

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
  subtitle: string | null;
  description: string;
  images: string[];
  yearBuilt: number | null;
  status: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
  openingHours: string | null;
  phone: string | null;
  website: string | null;
  tags: string[];
};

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
    return `${(meters / 1000).toFixed(2)} км`;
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
   PAGE
========================================= */

export default function ExcursionDetailClient() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;

  const [excursion, setExcursion] = useState<Excursion | null>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);

  const [isImageOpen, setIsImageOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  /* =========================================
     LOAD EXCURSION + PLACES
  ========================================= */

  useEffect(() => {
    if (!slug) return;

    const controller = new AbortController();

    const load = async () => {
      try {
        setLoading(true);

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

        const found = data.excursions.find(
          (item: Excursion) =>
            item.slug === slug && item.status === "published"
        );

        if (!found) {
          setExcursion(null);
          setPlaces([]);
          return;
        }

        const normalizedExcursion: Excursion = {
          ...found,
          placeIds: Array.isArray(found.placeIds)
            ? found.placeIds.map(Number)
            : [],
          path: isValidRoute(found.path) ? found.path : null,
          isLoop: Boolean(found.isLoop),
          routeUpdatedAt: found.routeUpdatedAt ?? null,
        };

        setExcursion(normalizedExcursion);

        const loadedPlaces = await Promise.all(
          normalizedExcursion.placeIds.map(async (id: number) => {
            const placeResponse = await fetch(`/api/places/${id}`, {
              cache: "no-store",
              signal: controller.signal,
            });

            if (!placeResponse.ok) return null;

            const place = await placeResponse.json();

            return place?.id ? place : null;
          })
        );

        if (controller.signal.aborted) return;

        setPlaces(
          loadedPlaces.filter((place): place is Place => Boolean(place))
        );
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        console.error("Помилка завантаження екскурсії:", error);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    load();

    return () => controller.abort();
  }, [slug]);

  /* =========================================
     LIGHTBOX
  ========================================= */

  useEffect(() => {
    document.body.style.overflow = isImageOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [isImageOpen]);

  useEffect(() => {
    if (!isImageOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsImageOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isImageOpen]);

  /* =========================================
     LOADING / NOT FOUND
  ========================================= */

  if (loading) {
    return <LoadingSkeleton />;
  }

  if (!excursion) {
    notFound();
  }

  /* =========================================
     SAVED ROUTE
  ========================================= */

  const savedRoute = isValidRoute(excursion.path) ? excursion.path : null;
  const routeCoordinates = savedRoute?.geometry.coordinates ?? [];

  const routePoints = places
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

  const savedPlaceIds = savedRoute?.properties.placeIds ?? [];

  const isRouteOutdated =
    savedRoute !== null &&
    (savedPlaceIds.length !== excursion.placeIds.length ||
      savedPlaceIds.some((id, index) => id !== excursion.placeIds[index]));

  const routeDistance = savedRoute
    ? formatDistance(savedRoute.properties.distance)
    : null;

  const routeDuration = savedRoute
    ? formatDuration(Math.round(savedRoute.properties.duration / 60))
    : null;

  return (
    <main className="min-h-screen bg-white text-[color:var(--tour-text)]">
      {/* =========================================
          HERO
      ========================================= */}

      <section className="relative isolate h-[560px] min-h-[560px] w-full overflow-hidden pt-10 sm:h-[400px] sm:min-h-[400px] lg:h-[540px] lg:min-h-[540px]">
        {excursion.coverImage ? (
          <Image
            src={excursion.coverImage}
            alt={excursion.title}
            fill
            priority
            sizes="100vw"
            className="cursor-zoom-in object-cover"
            onClick={() => setIsImageOpen(true)}
          />
        ) : (
          <div className="absolute inset-0 bg-[color:var(--tour-placeholder)]" />
        )}

        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-black/10" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />

        <div className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-between px-5 py-7 sm:px-8 lg:flex-row lg:items-center lg:px-12 lg:py-8">
          <div className="flex max-w-[760px] flex-col items-start">
            <Link
              href="/site/Excursions"
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/90 px-4 py-2 text-sm font-semibold text-[color:var(--tour-primary-dark)] shadow-sm backdrop-blur-md transition hover:bg-white"
            >
              <ArrowLeft size={17} />
              Усі екскурсії
            </Link>

            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[color:var(--tour-primary-soft)] px-4 py-2 text-sm font-semibold text-[color:var(--tour-primary-dark)]">
              <Compass size={17} />
              Екскурсійний маршрут
            </div>

            <h1 className="max-w-[750px] text-3xl font-bold leading-[1.12] tracking-tight text-white sm:text-4xl md:text-5xl lg:text-[48px]">
              {excursion.title}
            </h1>

            {excursion.subtitle && (
              <p className="mt-4 max-w-[580px] text-base leading-7 text-white/90 sm:text-lg">
                {excursion.subtitle}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3 text-sm font-medium text-white">
              <div className="flex items-center gap-2">
                <Clock3 size={19} />
                {formatDuration(excursion.duration)}
              </div>

              <div className="flex items-center gap-2">
                <MapPin size={19} />
                {places.length} локацій
              </div>

              <div className="flex items-center gap-2">
                <Camera size={19} />
                Цікаві місця Черкас
              </div>
            </div>
          </div>

          {/* RIGHT CARD */}

          <div className="mt-5 hidden w-full max-w-[330px] self-end rounded-2xl bg-white p-5 shadow-xl lg:block lg:mt-0 lg:self-center">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[color:var(--tour-text)]">
                Маршрут у цифрах
              </h2>

              <Bookmark
                size={21}
                className="text-[color:var(--tour-text-muted)]"
              />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-sm text-[color:var(--tour-text-muted)]">
                  <Clock3
                    size={20}
                    className="text-[color:var(--tour-primary)]"
                  />
                  Тривалість
                </div>

                <span className="text-sm font-bold text-[color:var(--tour-text)]">
                  {formatDuration(excursion.duration)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-sm text-[color:var(--tour-text-muted)]">
                  <MapPin
                    size={20}
                    className="text-[color:var(--tour-primary)]"
                  />
                  Локації
                </div>

                <span className="text-sm font-bold text-[color:var(--tour-text)]">
                  {places.length}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-sm text-[color:var(--tour-text-muted)]">
                  <Camera
                    size={20}
                    className="text-[color:var(--tour-primary)]"
                  />
                  Фотолокації
                </div>

                <span className="text-sm font-bold text-[color:var(--tour-text)]">
                  {places.filter((p) => p.images?.length > 0).length}
                </span>
              </div>

              {savedRoute && (
                <>
                  <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-4">
                    <div className="flex items-center gap-3 text-sm text-[color:var(--tour-text-muted)]">
                      <Route
                        size={20}
                        className="text-[color:var(--tour-primary)]"
                      />
                      Відстань
                    </div>

                    <span className="text-sm font-bold text-[color:var(--tour-text)]">
                      {routeDistance}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-[color:var(--tour-text-muted)]">
                      Час пішки
                    </span>

                    <span className="text-sm font-bold text-[color:var(--tour-text)]">
                      {routeDuration}
                    </span>
                  </div>
                </>
              )}
            </div>

            {routePoints.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  document.getElementById("route-map")?.scrollIntoView({
                    behavior: "smooth",
                    block: "center",
                  });
                }}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[color:var(--tour-accent)] px-5 py-3 text-sm font-bold text-white transition hover:bg-[color:var(--tour-accent-hover)]"
              >
                <Compass size={18} />
                Переглянути маршрут
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (navigator.share) {
                  navigator
                    .share({
                      title: excursion.title,
                      text: excursion.subtitle || excursion.description,
                      url: window.location.href,
                    })
                    .catch(() => {});
                } else {
                  navigator.clipboard.writeText(window.location.href);
                }
              }}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[color:var(--tour-surface-muted)] px-5 py-3 text-sm font-semibold text-[color:var(--tour-text)] transition hover:bg-[color:var(--tour-surface-muted-hover)]"
            >
              <ArrowUpRight size={18} />
              Поділитися
            </button>
          </div>
        </div>
      </section>

      {/* =========================================
          ABOUT + MAP
      ========================================= */}

      <section className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-5 py-9 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12 lg:px-12">
        <div className="flex flex-col">
          <h2 className="text-2xl font-bold tracking-tight text-[color:var(--tour-text)] sm:text-3xl">
            Про маршрут
          </h2>

          <p className="mt-4 whitespace-pre-line text-[15px] leading-[1.65] text-[color:var(--tour-text-body)] sm:text-base">
            {excursion.description}
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3 rounded-2xl bg-[color:var(--tour-primary-soft)] p-4 sm:p-5">
            <div className="flex items-center gap-2 sm:gap-3">
              <MapPin
                size={25}
                className="shrink-0 text-[color:var(--tour-primary)]"
              />
              <span className="text-xs font-medium leading-5 text-[color:var(--tour-text-body)] sm:text-sm">
                Цікаві локації
              </span>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <Compass
                size={25}
                className="shrink-0 text-[color:var(--tour-primary)]"
              />
              <span className="text-xs font-medium leading-5 text-[color:var(--tour-text-body)] sm:text-sm">
                Нові враження
              </span>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <Camera
                size={25}
                className="shrink-0 text-[color:var(--tour-primary)]"
              />
              <span className="text-xs font-medium leading-5 text-[color:var(--tour-text-body)] sm:text-sm">
                Фотолокації
              </span>
            </div>
          </div>
        </div>

{/* MAP */}

{routePoints.length > 0 && (
  <div
    id="route-map"
    className="relative h-[300px] overflow-hidden rounded-2xl border border-[color:var(--tour-border)] bg-[color:var(--tour-placeholder)] shadow-sm sm:h-[340px] lg:h-[350px]"
  >
    <Map
      id={`map-excursion-${excursion.id}`}
      points={routePoints}
      routeCoordinates={routeCoordinates}
      isLoop={excursion.isLoop}
    />

    <div className="absolute right-3 top-3 z-[500] rounded-lg bg-white/95 px-4 py-2 text-sm font-semibold text-[color:var(--tour-text)] shadow-md backdrop-blur-sm">
            </div>

            {savedRoute && (
              <div className="absolute bottom-3 left-3 z-[500] flex flex-wrap gap-2">
                <span className="rounded-lg bg-white/95 px-3 py-2 text-xs font-semibold text-gray-800 shadow">
                  {routeDistance}
                </span>

                <span className="rounded-lg bg-white/95 px-3 py-2 text-xs font-semibold text-gray-800 shadow">
                  {routeDuration}
                </span>

                {excursion.isLoop && (
                  <span className="rounded-lg bg-white/95 px-3 py-2 text-xs font-semibold text-gray-800 shadow">
                    Кільцевий маршрут
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* =========================================
          PLACES + TIPS
      ========================================= */}

      {places.length > 0 && (
        <section className="mx-auto grid max-w-[1440px] grid-cols-1 items-start gap-9 px-5 pb-16 sm:px-8 lg:grid-cols-[1.2fr_0.8fr] lg:gap-12 lg:px-12">
          <div>
            <div className="mb-7">
              <h2 className="text-2xl font-bold tracking-tight text-[color:var(--tour-text)] sm:text-3xl">
                Маршрут у деталях
              </h2>

              <p className="mt-2 text-sm text-[color:var(--tour-text-muted)] sm:text-base">
                Місця, які варто відвідати під час подорожі
              </p>
            </div>

            <div className="relative">
              <div className="absolute bottom-8 left-[15px] top-5 w-[3px] rounded-full bg-[color:var(--tour-border)]" />

              <div className="space-y-7">
                {places.map((place, index) => (
                  <motion.div
                    key={place.id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{
                      duration: 0.4,
                      delay: index * 0.05,
                    }}
                    className="relative grid grid-cols-1 gap-4 pl-12 sm:grid-cols-[1fr_0.9fr] sm:gap-5"
                  >
                    <div className="relative">
                      <div className="absolute -left-12 top-0 z-10 flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-white bg-[color:var(--tour-primary)] text-sm font-bold text-white shadow-sm">
                        {index + 1}
                      </div>

                      <Link
                        href={`/site/PlacePage/${place.id}`}
                        className="group inline-block"
                      >
                        <h3 className="text-base font-bold text-[color:var(--tour-text)] transition-colors group-hover:text-[color:var(--tour-primary)] sm:text-lg">
                          {place.title}
                        </h3>

                        {place.subtitle && (
                          <p className="mt-2 text-sm leading-6 text-[color:var(--tour-text-muted)]">
                            {place.subtitle}
                          </p>
                        )}

                        <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[color:var(--tour-primary)] transition-all group-hover:gap-2">
                          Детальніше
                          <ArrowUpRight size={15} />
                        </span>
                      </Link>
                    </div>

                    <Link
                      href={`/site/PlacePage/${place.id}`}
                      className="group relative block aspect-[16/9] overflow-hidden rounded-xl bg-[color:var(--tour-placeholder)]"
                    >
                      {place.images?.[0] ? (
                        <Image
                          src={place.images[0]}
                          alt={place.title}
                          fill
                          sizes="(max-width: 640px) 100vw, 40vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-[color:var(--tour-text-subtle)]">
                          Фото відсутнє
                        </div>
                      )}
                    </Link>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>

          {/* TIPS */}

          <aside className="hidden space-y-5 lg:block">
            <div className="rounded-2xl bg-[color:var(--tour-accent-soft)] p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <Lightbulb
                  size={27}
                  className="text-[color:var(--tour-accent)]"
                />

                <h3 className="text-xl font-bold text-[color:var(--tour-text)]">
                  Корисно знати
                </h3>
              </div>

              <div className="space-y-4 text-sm leading-6 text-[color:var(--tour-text-body)]">
                {[
                  "Заздалегідь ознайомтеся з усіма локаціями маршруту",
                  "Обирайте зручне взуття для прогулянки",
                  "Візьміть із собою воду та фотоапарат",
                  "Перевірте графік роботи окремих локацій перед відвідуванням",
                ].map((tip, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <span className="mt-1 font-bold text-[color:var(--tour-primary)]">
                      ✓
                    </span>
                    <p>{tip}</p>
                  </div>
                ))}
              </div>
            </div>

            {savedRoute && (
              <div className="rounded-2xl border border-[color:var(--tour-border)] bg-white p-5">
                <h3 className="text-lg font-bold text-[color:var(--tour-text)]">
                  Інформація про маршрут
                </h3>

                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="text-[color:var(--tour-text-muted)]">
                      Відстань
                    </span>
                    <strong>{routeDistance}</strong>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-[color:var(--tour-text-muted)]">
                      Час пішки
                    </span>
                    <strong>{routeDuration}</strong>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-[color:var(--tour-text-muted)]">
                      Точок геометрії
                    </span>
                    <strong>{routeCoordinates.length}</strong>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-[color:var(--tour-text-muted)]">
                      Тип
                    </span>
                    <strong>
                      {excursion.isLoop ? "Кільцевий" : "Лінійний"}
                    </strong>
                  </div>
                </div>

                {excursion.routeUpdatedAt && (
                  <p className="mt-4 border-t border-gray-100 pt-3 text-xs text-gray-400">
                    Побудовано:{" "}
                    {new Date(excursion.routeUpdatedAt).toLocaleString(
                      "uk-UA"
                    )}
                  </p>
                )}
              </div>
            )}

            {isRouteOutdated && savedRoute && (
              <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                Увага: збережена геометрія маршруту не відповідає поточному
                порядку локацій.
              </p>
            )}
          </aside>
        </section>
      )}

      {/* =========================================
          LIGHTBOX
      ========================================= */}

      {mounted &&
        excursion.coverImage &&
        createPortal(
          <AnimatePresence>
            {isImageOpen && (
              <motion.div
                className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/95 p-4 backdrop-blur-md"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsImageOpen(false)}
              >
                <motion.div
                  className="relative h-[90vh] w-[95vw]"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.25 }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <Image
                    src={excursion.coverImage}
                    alt={excursion.title}
                    fill
                    sizes="95vw"
                    className="object-contain"
                  />
                </motion.div>

                <button
                  type="button"
                  onClick={() => setIsImageOpen(false)}
                  aria-label="Закрити фото"
                  className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/30"
                >
                  <X size={25} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </main>
  );
}

/* =========================================
   LOADING SKELETON
========================================= */

function LoadingSkeleton() {
  return (
    <main className="min-h-screen bg-white">
      <div className="h-[340px] animate-pulse bg-[color:var(--tour-placeholder)]" />

      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-5 py-10 lg:grid-cols-2 lg:px-12">
        <div className="space-y-5">
          <div className="h-9 w-2/3 animate-pulse rounded-lg bg-gray-200" />
          <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-gray-100" />
          <div className="h-4 w-4/6 animate-pulse rounded bg-gray-100" />
          <div className="h-20 animate-pulse rounded-xl bg-gray-100" />
        </div>

        <div className="h-[280px] animate-pulse rounded-2xl bg-gray-200" />
      </div>

      <div className="mx-auto max-w-[1440px] space-y-6 px-5 py-10 lg:px-12">
        <div className="h-9 w-1/3 animate-pulse rounded-lg bg-gray-200" />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="h-40 animate-pulse rounded-xl bg-gray-100" />
          <div className="h-40 animate-pulse rounded-xl bg-gray-100" />
        </div>
      </div>
    </main>
  );
}