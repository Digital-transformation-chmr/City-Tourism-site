"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, notFound } from "next/navigation";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Calendar,
  Camera,
  Clock3,
  Globe,
  Landmark,
  MapPin,
  Phone,
  Tag,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Map from "../../../components/UI/map";
import { Place } from "@/app/components/Places/placeCard";

export default function PlaceDetailClient() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [place, setPlace] = useState<Place | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const [activeImage, setActiveImage] = useState(0);
  const [isImageOpen, setIsImageOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Завантаження місця
  useEffect(() => {
    if (!id) return;

    const controller = new AbortController();

    const load = async () => {
      try {
        setLoading(true);
        setFailed(false);

        const res = await fetch(`/api/places/${id}`, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!res.ok) {
          setFailed(true);
          return;
        }

        const data = await res.json();

        if (!data?.id) {
          setFailed(true);
          return;
        }

        setPlace(data);
        setActiveImage(0);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        console.error("Помилка завантаження місця:", error);
        setFailed(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    load();

    return () => controller.abort();
  }, [id]);

  const imagesCount = place?.images?.length ?? 0;

  const nextImage = () => {
    if (!imagesCount) return;
    setActiveImage((prev) => (prev + 1) % imagesCount);
  };

  const prevImage = () => {
    if (!imagesCount) return;
    setActiveImage((prev) => (prev === 0 ? imagesCount - 1 : prev - 1));
  };

  // Блокування прокручування для Lightbox
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = isImageOpen ? "hidden" : prevOverflow;

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isImageOpen]);

  // Клавіатура для Lightbox
  useEffect(() => {
    if (!isImageOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsImageOpen(false);
      if (event.key === "ArrowRight") nextImage();
      if (event.key === "ArrowLeft") prevImage();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isImageOpen, imagesCount]);

  if (loading) return <LoadingSkeleton />;

  if (failed || !place) notFound();

  const hasCoords =
    place.lat != null &&
    place.lng != null &&
    Number.isFinite(Number(place.lat)) &&
    Number.isFinite(Number(place.lng));
  const hasImages = imagesCount > 0;

  const websiteUrl = place.website
    ? String(place.website).startsWith("http")
      ? String(place.website)
      : `https://${place.website}`
    : null;

  return (
    <main className="min-h-screen bg-white text-[color:var(--tour-text)]">
      {/* =========================================
          HERO
      ========================================= */}

      <section className="relative isolate h-[420px] min-h-[420px] w-full overflow-hidden pt-10 sm:h-[400px] sm:min-h-[400px] lg:h-[540px] lg:min-h-[540px]">
        {hasImages ? (
          place.images.map((img, i) => (
            <Image
              key={img}
              src={img}
              alt={place.title}
              fill
              sizes="100vw"
              priority={i === activeImage}
              className={`object-cover transition-opacity duration-1000 ${
                i === activeImage
                  ? "cursor-zoom-in opacity-100"
                  : "pointer-events-none opacity-0"
              }`}
              onClick={() => setIsImageOpen(true)}
            />
          ))
        ) : (
          <div className="absolute inset-0 bg-[color:var(--tour-placeholder)]" />
        )}

        {/* Затемнення */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

        <div className="pointer-events-none relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-between px-5 py-7 sm:px-8 lg:px-12 lg:py-10">
          <div className="pointer-events-auto">
            <Link
              href="/site/Attractions"
              className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/90 px-4 py-2 text-sm font-semibold text-[color:var(--tour-primary-dark)] shadow-sm backdrop-blur-md transition hover:bg-white"
            >
              <ArrowLeft size={17} />
              Назад до локацій
            </Link>
          </div>

          <div>
            <h1 className="max-w-[900px] text-3xl font-bold leading-[1.12] tracking-tight text-white sm:text-4xl md:text-5xl lg:text-[48px]">
              {place.title}
            </h1>

            {/* Мініатюри */}
            {imagesCount > 1 && (
              <div className="pointer-events-auto mt-5 flex flex-wrap gap-2">
                {place.images.map((img, i) => (
                  <button
                    key={img}
                    type="button"
                    onClick={() => setActiveImage(i)}
                    aria-label={`Фото ${i + 1}`}
                    className={`relative h-12 w-[76px] overflow-hidden rounded-lg border-2 transition ${
                      i === activeImage
                        ? "border-white"
                        : "border-white/30 opacity-80 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={img}
                      alt=""
                      fill
                      sizes="76px"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* =========================================
          ПРО МІСЦЕ + КАРТА
      ========================================= */}

      <section className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-5 py-9 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12 lg:px-12">
        {/* Про місце */}
        <div className="flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <h2 className="text-2xl font-bold tracking-tight text-[color:var(--tour-text)] sm:text-3xl">
              Про місце
            </h2>

            {place.tags && place.tags.length > 0 && (
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Tag
                  size={16}
                  className="text-[color:var(--tour-text-muted)]"
                />
                {place.tags.map((tag, i) => (
                  <span
                    key={`${tag}-${i}`}
                    className="rounded-full border border-[color:var(--tour-primary-border)] bg-[color:var(--tour-primary-soft)] px-3 py-1 text-sm font-medium text-[color:var(--tour-primary-dark)]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {place.subtitle && (
            <p className="mt-3 text-base font-medium leading-7 text-[color:var(--tour-text-muted)] sm:text-lg">
              {place.subtitle}
            </p>
          )}

          <p className="mt-4 whitespace-pre-line text-[15px] leading-[1.65] text-[color:var(--tour-text-body)] sm:text-base">
            {place.description}
          </p>

          {/* Основні факти */}
          <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl bg-[color:var(--tour-primary-soft)] p-4 sm:grid-cols-2 sm:p-5">
            <InfoItem
              icon={<Landmark size={22} />}
              label="Статус"
              value={place.status || "Визначне місце"}
            />

            {place.yearBuilt && (
              <InfoItem
                icon={<Calendar size={22} />}
                label="Рік"
                value={`${place.yearBuilt}`}
              />
            )}

            {place.address && (
              <InfoItem
                icon={<MapPin size={22} />}
                label="Адреса"
                value={place.address}
              />
            )}

            {hasImages && (
              <InfoItem
                icon={<Camera size={22} />}
                label="Фото"
                value={`${imagesCount}`}
              />
            )}

            {place.openingHours && (
              <InfoItem
                icon={<Clock3 size={22} />}
                label="Години роботи"
                value={place.openingHours}
                multiline
              />
            )}

            {place.phone && (
              <InfoItem
                icon={<Phone size={22} />}
                label="Телефон"
                value={
                  <a
                    href={`tel:${String(place.phone).replace(/[^\d+]/g, "")}`}
                    className="hover:text-[color:var(--tour-primary)] hover:underline"
                  >
                    {place.phone}
                  </a>
                }
              />
            )}

            {websiteUrl && (
              <InfoItem
                icon={<Globe size={22} />}
                label="Вебсайт"
                value={
                  <a
                    href={websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="break-all text-[color:var(--tour-primary)] underline hover:text-[color:var(--tour-primary-dark)]"
                  >
                    {place.website}
                  </a>
                }
              />
            )}
          </div>
        </div>

        {/* Карта */}
        <div className="flex flex-col gap-6">
          {hasCoords && (
            <div
              id="place-map"
              className="relative h-[300px] overflow-hidden rounded-2xl border border-[color:var(--tour-border)] bg-[color:var(--tour-placeholder)] shadow-sm sm:h-[340px] lg:h-[380px]"
            >
                <Map
                    id={`map-page-${place.id}`}
                    lat={Number(place.lat)}
                    lng={Number(place.lng)}
                    title={place.title || "Cherkasy"}
                    />
              {place.address && (
                <div className="absolute right-3 top-3 z-[500] max-w-[80%] rounded-lg bg-white/95 px-4 py-2 text-sm font-semibold text-[color:var(--tour-text)] shadow-md backdrop-blur-sm">
                  <span className="flex items-center gap-2">
                    <MapPin
                      size={16}
                      className="shrink-0 text-[color:var(--tour-primary)]"
                    />
                    <span className="truncate">{place.address}</span>
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* =========================================
          LIGHTBOX
      ========================================= */}

      {mounted &&
        hasImages &&
        createPortal(
          <AnimatePresence>
            {isImageOpen && (
              <motion.div
                className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/95 p-4 backdrop-blur-md"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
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
                    src={place.images[activeImage]}
                    alt={place.title}
                    fill
                    sizes="95vw"
                    className="object-contain"
                    priority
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

                {imagesCount > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        prevImage();
                      }}
                      aria-label="Попереднє фото"
                      className="absolute left-5 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/30"
                    >
                      <span className="h-3 w-3 translate-x-0.5 rotate-45 border-b-2 border-l-2" />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        nextImage();
                      }}
                      aria-label="Наступне фото"
                      className="absolute right-5 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/30"
                    >
                      <span className="h-3 w-3 -translate-x-0.5 rotate-45 border-r-2 border-t-2" />
                    </button>

                    <div className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-white/15 px-4 py-2 text-sm text-white backdrop-blur-md">
                      {activeImage + 1} / {imagesCount}
                    </div>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </main>
  );
}

// =========================================
// HELPERS
// =========================================

function InfoItem({
  icon,
  label,
  value,
  multiline,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  multiline?: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 shrink-0 text-[color:var(--tour-primary)]">
        {icon}
      </span>
      <div className="min-w-0 text-sm leading-5">
        <div className="text-xs text-[color:var(--tour-text-muted)]">
          {label}
        </div>
        <div
          className={`font-semibold text-[color:var(--tour-text-body)] ${
            multiline ? "whitespace-pre-line" : ""
          }`}
        >
          {value}
        </div>
      </div>
    </div>
  );
}

// =========================================
// LOADING SKELETON
// =========================================

function LoadingSkeleton() {
  return (
    <main className="min-h-screen bg-white">
      <div className="h-[340px] animate-pulse bg-[color:var(--tour-placeholder)] lg:h-[540px]" />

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
    </main>
  );
}