"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { motion, AnimatePresence, useTransform, useMotionValue } from "motion/react";
import {
  MapPin,
  Clock,
  Phone,
  Globe,
  Utensils,
  Sandwich,
  Coffee,
  Pizza,
  Wine,
  Tag,
} from "lucide-react";
import Link from "next/link";
import gsap from "gsap";
import SplitText from "@/components/SplitText";

export interface Place {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  images: string[];
  yearBuilt?: number;
  status?: string;
  type: string;
  visiting?: string;
  address?: string;
  lat?: number;
  lng?: number;
  openingHours?: string;
  phone?: string | any;
  website?: string | any;
  tags: string[];
}

type CategoryKey = "Ресторани" | "Кафе" | "Кав'ярні" | "Піцерії" | "Бари";

const CATEGORIES: {
  key: CategoryKey;
  icon: React.ComponentType<{ size?: number; color?: string }>;
  chapter: string;
  match: string;
}[] = [
  { key: "Ресторани", icon: Utensils, chapter: "Розділ I", match: "Ресторан" },
  { key: "Кафе", icon: Sandwich, chapter: "Розділ II", match: "Кафе" },
  { key: "Кав'ярні", icon: Coffee, chapter: "Розділ III", match: "Кав'ярня" },
  { key: "Піцерії", icon: Pizza, chapter: "Розділ IV", match: "Піцерія" },
  { key: "Бари", icon: Wine, chapter: "Розділ V", match: "Бар" },
];

// глибина трикутного вирізу знизу закладки (px)
const NOTCH = 12;
// наскільки закладка фізично довша й виступає вище за верхній край
// смужки — так вона виглядає прикріпленою до краю, а не підвішеною
// окремо в повітрі
const PROTRUDE = 800;

const ease = [0.22, 1, 0.36, 1] as const;

function resetScrollToTop() {
  window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

interface BookmarkTabProps {
  cat: (typeof CATEGORIES)[number];
  index: number;
  active: boolean;
  onSelect: () => void;
  tabRef: (el: HTMLButtonElement | null) => void;
  isAnimatingRef: React.MutableRefObject<boolean>;
}

function BookmarkTab({
  cat,
  index,
  active,
  onSelect,
  tabRef,
  isAnimatingRef,
}: BookmarkTabProps) {
  const Icon = cat.icon;
  const dragY = useMotionValue(0);
  const scaleX = useTransform(dragY, [0, 150], [1, 0.75]);

  return (
    <motion.button
      ref={tabRef}
      type="button"
      drag="y"
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.1 }}
      dragMomentum={false}
      style={{
        y: dragY,
        scaleX,
        clipPath: `polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - ${NOTCH}px), 0 100%)`,
        background: active ? "var(--accent)" : "var(--muted)",
        boxShadow: "0 4px 8px rgba(0,0,0,0.18)",
        marginTop: -PROTRUDE,
        paddingTop: PROTRUDE + 10,
        willChange: "transform",
        originX: 0.5,
        originY: 0,
      }}
      onDragEnd={(_event, info) => {
        if (info.offset.y > 40 && !active && !isAnimatingRef.current) {
          onSelect();
        }
      }}
      animate={{
        rotate: active ? [0, -0.1, 0.1, 0] : [0, -0.2, 0.2, 0],
      }}
      transition={{
        duration: active ? 8 : 10,
        repeat: Infinity,
        repeatType: "mirror",
        ease: "easeInOut",
        delay: index * 0.5,
      }}
      whileTap={{
        scaleY: 1.03,
      }}
      onClick={() => {
        if (!active && !isAnimatingRef.current) {
          onSelect();
        }
      }}
      title={cat.key}
      aria-label={cat.key}
      aria-current={active ? "page" : undefined}
      className="relative flex w-8 cursor-pointer items-start justify-center border-none pb-4 transition-[filter] select-none touch-none hover:brightness-110 sm:w-11"
    >
      <Icon size={17} color="var(--paper-l)" />
    </motion.button>
  );
}

export default function WhereToEatClient() {
  useEffect(() => {
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    resetScrollToTop();
    const rafId = requestAnimationFrame(() => {
      resetScrollToTop();
      requestAnimationFrame(resetScrollToTop);
    });

    return () => {
      cancelAnimationFrame(rafId);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, []);

  const [places, setPlaces] = useState<Place[]>([]);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<CategoryKey>("Ресторани");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dir, setDir] = useState(1);
  const [pageFlipKey, setPageFlipKey] = useState(0);

  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const isAnimating = useRef(false);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const res = await fetch("/api/places", { cache: "no-store" });
        if (!res.ok) {
          throw new Error("Не вдалося завантажити заклади");
        }
        const data = await res.json();
        if (!active || !Array.isArray(data)) return;
        setPlaces(data);
      } catch (error) {
        console.error("Помилка завантаження закладів:", error);
      }
    };

    load();

    return () => {
      active = false;
    };
  }, []);

  // закладки "випадають" згори один раз при заході на сторінку
  useEffect(() => {
    const tabs = tabRefs.current.filter(Boolean) as HTMLButtonElement[];
    if (!tabs.length) return;
    gsap.fromTo(
      tabs,
      { y: -24 },
      { y: 0, duration: 0.6, ease: "back.out(1.7)", stagger: 0.1 }
    );
  }, []);

  const searched = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return places;
    return places.filter((p) => p.title.toLowerCase().includes(query));
  }, [places, search]);

  const filtered = useMemo(() => {
    const cat = CATEGORIES.find((c) => c.key === activeCategory)!;
    return searched.filter((p) => p.type?.includes(cat.match));
  }, [searched, activeCategory]);

  const selected: Place | null =
    filtered.find((p) => p.id === selectedId) ?? filtered[0] ?? null;

  const chapterInfo = CATEGORIES.find((c) => c.key === activeCategory)!;
  const selectedIndex = selected
    ? filtered.findIndex((p) => p.id === selected.id)
    : -1;

  const websiteHref = useMemo(() => {
    if (!selected?.website) return null;
    const raw = String(selected.website).trim();
    if (!raw) return null;
    return raw.startsWith("http://") || raw.startsWith("https://")
      ? raw
      : `https://${raw}`;
  }, [selected?.website]);

  function switchCategory(key: CategoryKey) {
    const ci = CATEGORIES.findIndex((c) => c.key === activeCategory);
    const ni = CATEGORIES.findIndex((c) => c.key === key);
    setDir(ni > ci ? 1 : -1);
    setActiveCategory(key);
    setSelectedId(null);
    setPageFlipKey((k) => k + 1);
  }

  function selectPlace(id: string) {
    setSelectedId(id);
    setPageFlipKey((k) => k + 1);
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#e8e2d4] pt-12 md:h-screen">
      {/* ── Running header / title bar ── */}
      <div className="flex flex-shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] bg-[var(--paper-l)] px-4 py-3 sm:px-6 md:px-10">
        <div className="order-1 flex flex-shrink-0 items-center gap-3 sm:gap-6">
          <span
            className="text-3xl uppercase text-[var(--muted)]"
            style={{ letterSpacing: "0.2em" }}
          >
            Черкаси
          </span>
          <span className="hidden text-[var(--rule)] sm:inline">·</span>
          <span className="hidden text-[20px] italic text-[var(--muted)] sm:inline">
            Гастрономічний путівник
          </span>
        </div>

        {/* Category bookmarks */}
        <div className="relative order-2 z-[120] ml-auto flex flex-shrink-0 items-start gap-1.5 self-start sm:order-3 sm:ml-0 sm:gap-2">
          {CATEGORIES.map((cat, i) => (
            <BookmarkTab
              key={cat.key}
              cat={cat}
              index={i}
              active={cat.key === activeCategory}
              tabRef={(el) => {
                tabRefs.current[i] = el;
              }}
              isAnimatingRef={isAnimating}
              onSelect={() => switchCategory(cat.key)}
            />
          ))}
        </div>
      </div>

      {/* ── Book spread ── */}
      <div className="flex flex-1 flex-col bg-[#d4ccbc] md:flex-row md:overflow-hidden">
        {/* LEFT PAGE */}
        <div
          className="flex w-full flex-shrink-0 flex-col border-b border-[var(--rule)] bg-[var(--paper-l)] md:w-[300px] md:overflow-hidden md:border-b-0 md:border-r"
          style={{ boxShadow: "2px 0 12px rgba(0,0,0,0.08)" }}
        >
          <div className="flex-shrink-0 border-b border-[var(--rule)] px-4 pb-3 pt-4 sm:px-6 sm:pb-4 sm:pt-6 md:px-8 md:pb-6 md:pt-8">
            <p
              className="text-lg uppercase text-[var(--muted)]"
              style={{ letterSpacing: "0.3em" }}
            >
              {chapterInfo.chapter}
            </p>
            <AnimatePresence mode="wait">
              <motion.h2
                key={activeCategory}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.3, ease }}
                className="mt-1 text-3xl font-bold leading-tight text-[var(--ink)]"
              >
                <SplitText
                  text={activeCategory}
                  className="text-center text-2xl font-semibold"
                  delay={80}
                  duration={0.5}
                  ease="power3.out"
                  splitType="chars"
                  from={{ opacity: 0, y: 40 }}
                  to={{ opacity: 1, y: 0 }}
                  threshold={0.1}
                  rootMargin="-100px"
                  textAlign="center"
                />
              </motion.h2>
            </AnimatePresence>
            <div className="mt-2.5 h-px w-7 bg-[var(--accent)]" />

            {/* SEARCH */}
            <label htmlFor="where-to-eat-search" className="sr-only">
              Пошук закладу за назвою
            </label>
            <input
              id="where-to-eat-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Пошук по назві…"
              className="order-3 mt-2 w-full border border-[var(--rule)] bg-[var(--paper-r)] px-3 py-1.5 text-lg text-[var(--ink)] outline-none sm:order-2 sm:w-auto sm:max-w-xs sm:flex-1"
              style={{ letterSpacing: "0.04em" }}
            />
          </div>

          {/* Place list */}
          <div
            className="flex-1 overflow-x-auto py-3 md:overflow-x-visible md:overflow-y-auto md:py-4"
            style={{ scrollbarWidth: "none" }}
          >
            {filtered.length === 0 && (
              <p className="px-4 py-4 text-lg italic text-[var(--muted)] sm:px-8">
                Нічого не знайдено
              </p>
            )}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeCategory + search}
                initial={{ opacity: 0, x: dir * 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: dir * -10 }}
                transition={{ duration: 0.35, ease }}
                className="flex gap-2 px-4 sm:px-8 md:block md:px-0"
              >
                {filtered.map((place, i) => {
                  const isActive = Boolean(selected && place.id === selected.id);
                  return (
                    <motion.button
                      key={place.id}
                      type="button"
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: 0.25,
                        delay: i * 0.045,
                        ease,
                      }}
                      onClick={() => selectPlace(place.id)}
                      className="w-[190px] flex-shrink-0 cursor-pointer border-none bg-none p-0 text-left md:w-full"
                    >
                      <div
                        className={`flex items-start gap-3 border px-3 py-2.5 transition-colors duration-200 md:border-0 md:border-l-[3px] md:px-8 md:py-3 ${
                          isActive
                            ? "border-[var(--accent)] bg-[var(--accent)]/[0.07] md:border-l-[var(--accent)]"
                            : "border-[var(--rule)] md:border-l-transparent"
                        }`}
                      >
                        <span className="hidden min-w-[16px] pt-[3px] text-right text-lg text-[var(--muted)] md:inline">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-lg leading-tight ${
                              isActive
                                ? "font-bold text-[var(--ink)]"
                                : "font-normal text-[var(--muted)]"
                            }`}
                          >
                            {place.title}
                          </p>
                          {place.subtitle && (
                            <p className="mt-0.5 truncate text-lg italic text-[var(--muted)]">
                              {place.subtitle}
                            </p>
                          )}
                        </div>
                        {place.status && (
                          <span
                            className="mt-0.5 hidden flex-shrink-0 border border-[var(--accent)]/[0.27] px-1.5 py-0.5 text-sm uppercase text-[var(--accent)] md:inline-block"
                            style={{ letterSpacing: "0.08em" }}
                          >
                            {place.status}
                          </span>
                        )}
                      </div>

                      {i < filtered.length - 1 && (
                        <div className="mx-2 hidden border-b border-dotted border-[var(--rule)] md:block" />
                      )}
                    </motion.button>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="hidden flex-shrink-0 items-center justify-between border-t border-[var(--rule)] px-8 py-4 md:flex">
            <span className="text-lg italic text-[var(--muted)]">
              Де поїсти
            </span>
            <span className="text-lg text-[var(--muted)]">
              {filtered.length}
            </span>
          </div>
        </div>

        {/* SPINE shadow — desktop only */}
        <div
          className="hidden w-1.5 flex-shrink-0 md:block"
          style={{
            background:
              "linear-gradient(to right, rgba(0,0,0,0.14), rgba(0,0,0,0.04))",
          }}
        />

        {/* RIGHT PAGE */}
        <div
          className="flex-1 md:overflow-hidden"
          style={{ perspective: "1600px" }}
        >
          <AnimatePresence mode="wait">
            {selected ? (
              <motion.div
                key={pageFlipKey}
                className="flex flex-col bg-[var(--paper-r)] md:h-full md:overflow-hidden"
                style={{
                  transformOrigin: "left center",
                  boxShadow: "-2px 0 8px rgba(0,0,0,0.04)",
                }}
                initial={{
                  rotateY: 40,
                  opacity: 0,
                  filter: "brightness(0.85)",
                }}
                animate={{ rotateY: 0, opacity: 1, filter: "brightness(1)" }}
                exit={{
                  rotateY: -25,
                  opacity: 0,
                  filter: "brightness(0.9)",
                }}
                transition={{ duration: 0.5, ease }}
              >
                <div className="flex flex-1 flex-col md:flex-row md:overflow-hidden">
                  {/* Image column */}
                  <div className="flex w-full flex-shrink-0 flex-col border-b border-[var(--rule)] md:w-[42%] md:overflow-hidden md:border-b-0 md:border-r">
                    <div className="flex flex-shrink-0 items-center justify-between border-b border-[var(--rule)] px-4 py-3 sm:px-6 md:px-7">
                      <span
                        className="text-lg uppercase italic text-[var(--muted)]"
                        style={{ letterSpacing: "0.22em" }}
                      >
                        {activeCategory}
                      </span>
                      <span className="text-lg text-[var(--muted)]">✦</span>
                    </div>

                    {selected.images?.[0] && (
                      <div className="flex flex-col px-4 pb-3 pt-4 sm:px-6 md:flex-1 md:overflow-hidden md:px-7 md:pb-4 md:pt-6">
                        <div
                          className="relative h-48 overflow-hidden border border-[var(--rule)] sm:h-64 md:h-auto md:flex-1"
                          style={{ minHeight: 0 }}
                        >
                          <img
                            src={selected.images[0]}
                            alt={selected.title}
                            className="h-full w-full object-cover"
                          />
                          <div
                            style={{
                              position: "absolute",
                              inset: 0,
                              boxShadow: "inset 0 0 30px rgba(0,0,0,0.18)",
                            }}
                          />
                        </div>
                        <p
                          className="mt-2 text-center text-lg italic text-[var(--muted)]"
                          style={{ letterSpacing: "0.04em" }}
                        >
                          {selected.title}
                          {selected.subtitle ? ` — ${selected.subtitle}` : ""}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-col gap-2 border-t border-[var(--rule)] px-4 pb-4 pt-3.5 sm:px-6 md:px-7 md:pb-5">
                      {selected.address && (
                        <div className="flex items-center gap-2 text-[var(--muted)]">
                          <MapPin size={10} className="flex-shrink-0" />
                          <span className="text-lg">{selected.address}</span>
                        </div>
                      )}
                      {selected.openingHours && (
                        <div className="flex items-center gap-2 text-[var(--muted)]">
                          <Clock size={10} className="flex-shrink-0" />
                          <span className="text-lg">
                            {selected.openingHours}
                          </span>
                        </div>
                      )}
                      {selected.phone && (
                        <div className="flex items-center gap-2 text-[var(--muted)]">
                          <Phone size={10} className="flex-shrink-0" />
                          <span className="text-lg">{selected.phone}</span>
                        </div>
                      )}
                      {websiteHref && (
                        <a
                          href={websiteHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 text-[var(--accent)] no-underline hover:underline"
                        >
                          <Globe size={10} className="flex-shrink-0" />
                          <span className="text-lg">Сайт закладу</span>
                        </a>
                      )}
                      {(selected.yearBuilt || selected.visiting) && (
                        <div className="mt-1 flex items-center justify-between">
                          {selected.yearBuilt && (
                            <span className="text-lg text-[var(--muted)]">
                              Засновано {selected.yearBuilt}
                            </span>
                          )}
                          {selected.visiting && (
                            <span className="text-[12px] text-[var(--muted)]">
                              {selected.visiting}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Text column */}
                  <div className="custom-scrollbar flex min-h-0 flex-1 flex-col px-4 py-5 sm:px-6 md:overflow-y-auto md:px-10 md:py-8">
                    <div className="mb-4 flex flex-shrink-0 items-center justify-between border-b border-[var(--rule)] pb-3 md:mb-6">
                      <span
                        className="text-[9px] uppercase text-[var(--muted)] sm:text-lg"
                        style={{ letterSpacing: "0.18em" }}
                      >
                        Гастрономічний путівник
                      </span>
                      <span className="text-lg text-[var(--muted)]">
                        {String(selectedIndex + 1).padStart(2, "0")} /{" "}
                        {String(filtered.length).padStart(2, "0")}
                      </span>
                    </div>

                    <h1
                      className="mb-2 font-bold leading-[1.15] text-[var(--ink)]"
                      style={{ fontSize: "clamp(1.5rem, 5vw, 2.8rem)" }}
                    >
                      {selected.title}
                    </h1>
                    {selected.subtitle && (
                      <p className="mb-1 text-lg italic text-[var(--muted)]">
                        {selected.subtitle}
                      </p>
                    )}

                    <div className="mb-4 mt-3 flex items-center gap-3 md:mb-5">
                      <div className="h-px flex-1 bg-[var(--rule)]" />
                      <span className="text-[12px] text-[var(--accent)]">❧</span>
                      <div className="h-px flex-1 bg-[var(--rule)]" />
                    </div>

                    <div className="min-h-0 flex-1 pr-2">
                      {selected.description && (
                        <p className="text-justify leading-[1.75] text-[var(--ink)] md:leading-[1.85]">
                          <span
                            className="float-left mr-2 mt-1 font-bold text-[var(--accent)]"
                            style={{ fontSize: "3.2em", lineHeight: 1 }}
                          >
                            {selected.description[0]}
                          </span>
                          {selected.description.slice(1)}
                        </p>
                      )}

                      {/* Tags */}
                      {selected.tags?.length > 0 && (
                        <div className="mt-5 flex flex-wrap gap-2 md:mt-6">
                          {selected.tags.map((tag) => (
                            <span
                              key={tag}
                              className="flex items-center gap-1 border border-[var(--rule)] px-2.5 py-[3px] text-lg text-[var(--muted)]"
                              style={{ letterSpacing: "0.04em" }}
                            >
                              <Tag size={9} />
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="mt-6 flex items-center gap-3 md:mt-8">
                        <Link
                          href={`/site/InteractiveMap?id=${selected.id}`}
                          onClick={resetScrollToTop}
                          className="inline-block w-full sm:w-auto"
                        >
                          <button
                            type="button"
                            className="w-full cursor-pointer bg-[var(--accent)] text-[var(--paper-r)] transition-colors duration-200 sm:w-auto"
                            style={{
                              fontSize: 14,
                              letterSpacing: "0.22em",
                              textTransform: "uppercase",
                              border: "none",
                              padding: "12px 22px",
                            }}
                          >
                            Прокласти маршрут
                          </button>
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-shrink-0 items-center justify-between border-t border-[var(--rule)] px-4 py-3 sm:px-6 md:px-10 md:py-4">
                  <span className="truncate text-lg italic text-[var(--muted)]">
                    {selected.title}
                  </span>
                  {selected.type && (
                    <span className="ml-2 flex-shrink-0 text-lg text-[var(--muted)]">
                      {selected.type}
                    </span>
                  )}
                </div>
              </motion.div>
            ) : (
              <div className="flex h-40 items-center justify-center bg-[var(--paper-r)] md:h-full">
                <p className="text-lg italic text-[var(--muted)]">
                  Нічого не знайдено за твоїм запитом
                </p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}