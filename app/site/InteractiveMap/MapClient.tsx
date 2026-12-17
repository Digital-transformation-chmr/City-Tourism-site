"use client";

import dynamic from "next/dynamic";
import {
  MapPin,
  Clock,
  Phone,
  Globe,
  Bus,
  TramFront,
  X,
  Search,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Place } from "@/app/components/Places/placeCard";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import "leaflet/dist/leaflet.css";

const MapContainer = dynamic(
  () => import("react-leaflet").then((m) => m.MapContainer),
  { ssr: false }
);
const TileLayer = dynamic(
  () => import("react-leaflet").then((m) => m.TileLayer),
  { ssr: false }
);
const Marker = dynamic(
  () => import("react-leaflet").then((m) => m.Marker),
  { ssr: false }
);
const Polyline = dynamic(
  () => import("react-leaflet").then((m) => m.Polyline),
  { ssr: false }
);

interface TransportRoute {
  id: string;
  number: string;
  transportType: "bus" | "trolleybus";
  color: string;
  path: [number, number][];
  isActive?: boolean;
}

const TYPE_COLORS: Record<string, string> = {
  Музей: "#a855f7",
  Парк: "#22c55e",
  Церква: "#eab308",
  Театр: "#3b82f6",
  Галерея: "#ec4899",
  "Пам'ятник": "#f97316",
  Готель: "#6788e6",
  Ресторан: "#5b24bf",
  Кафе: "#bf7b50",
};

const DEFAULT_COLOR = "#64748b";

const getColor = (type?: string) => {
  if (!type) return DEFAULT_COLOR;
  return TYPE_COLORS[type] ?? DEFAULT_COLOR;
};

function hasValidCoords(
  place: Place
): place is Place & { lat: number; lng: number } {
  const lat = Number(place.lat);
  const lng = Number(place.lng);
  return (
    place.lat != null &&
    place.lng != null &&
    Number.isFinite(lat) &&
    Number.isFinite(lng)
  );
}

export default function MapClient() {
  useEffect(() => {
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, []);

  const [places, setPlaces] = useState<Place[]>([]);
  const [activeType, setActiveType] = useState("Всі");
  const [selected, setSelected] = useState<Place | null>(null);
  const [leaflet, setLeaflet] = useState<typeof import("leaflet") | null>(
    null
  );

  const [routes, setRoutes] = useState<TransportRoute[]>([]);
  const [selectedRouteIds, setSelectedRouteIds] = useState<string[]>([]);

  const [activePanel, setActivePanel] = useState<"bus" | "trolleybus" | null>(
    null
  );

  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");

  const searchParams = useSearchParams();
  const placeId = searchParams.get("id");

  useEffect(() => {
    let active = true;

    import("leaflet").then((L) => {
      if (active) setLeaflet(L);
    });

    const load = async () => {
      try {
        const resPlaces = await fetch("/api/places", { cache: "no-store" });
        if (!resPlaces.ok) {
          throw new Error("Не вдалося завантажити місця");
        }
        const dataPlaces = await resPlaces.json();

        if (!active || !Array.isArray(dataPlaces)) return;
        setPlaces(dataPlaces);

        if (placeId) {
          const foundPlace = dataPlaces.find(
            (p: Place) => String(p.id) === String(placeId)
          );
          if (foundPlace) {
            setSelected(foundPlace);
          }
        }

        const resRoutes = await fetch("/api/transport-routes", {
          cache: "no-store",
        });
        if (!resRoutes.ok) {
          throw new Error("Не вдалося завантажити транспортні маршрути");
        }
        const dataRoutes = await resRoutes.json();

        if (!active || !Array.isArray(dataRoutes)) return;
        setRoutes(
          dataRoutes.filter((route: TransportRoute) => route.isActive !== false)
        );
      } catch (error) {
        console.error("Помилка завантаження карти:", error);
      }
    };

    load();

    return () => {
      active = false;
    };
  }, [placeId]);

  const toggleRoute = (id: string) => {
    setSelectedRouteIds((prev) =>
      prev.includes(id)
        ? prev.filter((routeId) => routeId !== id)
        : [...prev, id]
    );
  };

  const createIcon = (type?: string, isSelected = false) => {
    if (!leaflet) return undefined;
    const color = getColor(type);
    return leaflet.divIcon({
      className: "custom-pin",
      html: `
        <div class="pin ${isSelected ? "active" : ""}" style="background:${color}">
          <div class="pin-dot"></div>
        </div>
      `,
      iconSize: [30, 42],
      iconAnchor: [15, 42],
    });
  };

  const types = useMemo(
    () => [
      "Всі",
      ...Array.from(new Set(places.map((p) => p.type).filter(Boolean))),
    ],
    [places]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return places.filter((p) => {
      const matchType = activeType === "Всі" || p.type === activeType;
      const matchSearch = !query || p.title.toLowerCase().includes(query);
      return matchType && matchSearch && hasValidCoords(p);
    });
  }, [places, activeType, search]);

  const visibleMarkers = useMemo(() => {
    if (!selected) return filtered;
    return filtered.filter(
      (place) => String(place.id) === String(selected.id)
    );
  }, [filtered, selected]);

  const buses = useMemo(
    () => routes.filter((r) => r.transportType === "bus"),
    [routes]
  );
  const trolleybuses = useMemo(
    () => routes.filter((r) => r.transportType === "trolleybus"),
    [routes]
  );

  const activeRoutesOnMap = useMemo(
    () => routes.filter((route) => selectedRouteIds.includes(route.id)),
    [routes, selectedRouteIds]
  );

  const currentRoutes =
    activePanel === "bus"
      ? buses
      : activePanel === "trolleybus"
      ? trolleybuses
      : [];

  const websiteHref = useMemo(() => {
    if (!selected?.website) return null;
    const raw = String(selected.website).trim();
    if (!raw) return null;
    return raw.startsWith("http://") || raw.startsWith("https://")
      ? raw
      : `https://${raw}`;
  }, [selected?.website]);

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden pt-12">
      {/* TOP BAR */}
      <div className="relative z-10 flex items-center justify-between gap-3 border-b border-white/10 bg-black/30 px-6 pb-2 pt-4 backdrop-blur-md">
        <div className="flex flex-wrap gap-2">
          {types.map((type) => {
            const color = type === "Всі" ? null : getColor(type);
            const isActive = activeType === type;

            return (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setActiveType(type!);
                  setSelected(null);
                }}
                style={
                  isActive && color
                    ? { backgroundColor: color, borderColor: color }
                    : undefined
                }
                className={`rounded-full border px-4 py-1.5 text-sm transition ${
                  isActive
                    ? "text-white"
                    : "border-white/20 bg-black/30 text-white/70 hover:text-white"
                }`}
              >
                {type}
              </button>
            );
          })}
        </div>

        <div className="flex items-center">
          {!searchOpen ? (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Відкрити пошук місця"
              className="rounded-full border border-white/20 bg-black/30 p-2 text-white transition hover:border-white/40"
            >
              <Search size={18} />
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-full border border-white/20 bg-black/40 px-3 py-1">
              <Search size={16} className="text-white/60" />
              <input
                autoFocus
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Пошук місця..."
                className="w-40 bg-transparent text-sm text-white outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setSearchOpen(false);
                }}
                aria-label="Закрити пошук"
              >
                <X size={16} className="text-white/60 hover:text-white" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* MAP CONTAINER */}
      <div className="relative flex-1">
        <MapContainer
          center={[49.4444, 32.0598]}
          zoom={13}
          minZoom={10}
          maxZoom={17}
          className="z-0 h-full w-full"
          zoomControl={false}
          maxBounds={[
            [48.4, 28.0],
            [50.15, 33.75],
          ]}
          maxBoundsViscosity={1.0}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="© OpenStreetMap"
          />

          {activeRoutesOnMap.map((route) => (
            <Polyline
              key={route.id}
              positions={route.path}
              pathOptions={{
                color: route.color,
                weight: route.transportType === "trolleybus" ? 4 : 5,
                opacity: 0.85,
                lineJoin: "round",
                dashArray:
                  route.transportType === "trolleybus" ? "4, 4" : undefined,
              }}
            />
          ))}

          {leaflet &&
            visibleMarkers.map((place) => {
              if (!hasValidCoords(place)) return null;

              return (
                <Marker
                  key={place.id}
                  position={[Number(place.lat), Number(place.lng)]}
                  icon={createIcon(
                    place.type,
                    String(selected?.id) === String(place.id)
                  )}
                  eventHandlers={{
                    click: () => setSelected(place),
                  }}
                />
              );
            })}
        </MapContainer>

        {/* КНОПКИ ТРАНСПОРТУ */}
        <div className="absolute bottom-6 left-10 z-10 flex gap-3">
          <button
            type="button"
            onClick={() =>
              setActivePanel(activePanel === "bus" ? null : "bus")
            }
            aria-label="Маршрути автобусів"
            className={`flex items-center justify-center rounded-full border p-4 shadow-lg backdrop-blur-md transition-all duration-300 ${
              activePanel === "bus"
                ? "scale-110 border-amber-400 bg-amber-500/80 text-white"
                : "border-white/10 bg-black/60 text-white/80 hover:bg-black/80 hover:text-white"
            }`}
          >
            <Bus size={24} />
          </button>

          <button
            type="button"
            onClick={() =>
              setActivePanel(
                activePanel === "trolleybus" ? null : "trolleybus"
              )
            }
            aria-label="Маршрути тролейбусів"
            className={`flex items-center justify-center rounded-full border p-4 shadow-lg backdrop-blur-md transition-all duration-300 ${
              activePanel === "trolleybus"
                ? "scale-110 border-cyan-400 bg-cyan-500/80 text-white"
                : "border-white/10 bg-black/60 text-white/80 hover:bg-black/80 hover:text-white"
            }`}
          >
            <TramFront size={24} />
          </button>
        </div>

        {/* НИЖНЄ ВІКОНЦЕ ВИБОРУ МАРШРУТІВ */}
        <div
          className={`absolute bottom-6 left-6 z-20 max-h-[250px] w-[calc(100%-48px)] overflow-y-auto rounded-2xl border border-white/10 bg-black/85 p-5 shadow-2xl backdrop-blur-xl transition-all duration-500 ease-out sm:w-[400px] md:w-[500px] ${
            activePanel
              ? "pointer-events-auto translate-y-0 opacity-100"
              : "pointer-events-none translate-y-10 opacity-0"
          }`}
        >
          <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-2">
            <div className="flex items-center gap-2">
              {activePanel === "bus" ? (
                <Bus size={18} className="text-amber-400" />
              ) : (
                <TramFront size={18} className="text-cyan-400" />
              )}
              <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                Маршрути:{" "}
                {activePanel === "bus" ? "Автобуси" : "Тролейбуси"}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setActivePanel(null)}
              aria-label="Закрити список маршрутів"
              className="rounded-full p-1 text-white/40 transition hover:bg-white/5 hover:text-white"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {currentRoutes.map((route) => {
              const isSelected = selectedRouteIds.includes(route.id);
              return (
                <button
                  key={route.id}
                  type="button"
                  onClick={() => toggleRoute(route.id)}
                  style={
                    isSelected
                      ? {
                          backgroundColor: `${route.color}20`,
                          borderColor: route.color,
                          color: "#fff",
                        }
                      : undefined
                  }
                  className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                    isSelected
                      ? "bg-white/10 font-semibold"
                      : "border-white/10 bg-white/5 text-white/60 hover:border-white/30 hover:text-white"
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: route.color }}
                  />
                  {route.number}
                </button>
              );
            })}

            {activePanel && currentRoutes.length === 0 && (
              <span className="text-xs italic text-white/40">
                Немає доступних маршрутів
              </span>
            )}
          </div>
        </div>

        {/* ОВЕРЛЕЙ ДЛЯ САЙДБАРУ */}
        <div
          className={`absolute inset-0 z-10 transition-all duration-300 ease-in-out ${
            selected
              ? "pointer-events-auto bg-black/40"
              : "pointer-events-none bg-black/0"
          }`}
          onClick={() => setSelected(null)}
        />

        {/* САЙДБАР ДЕТАЛЕЙ МІСЦЯ */}
        <aside
          aria-label="Деталі обраного місця"
          className={`no-scrollbar absolute right-0 top-0 z-20 h-full w-[360px] transform overflow-y-auto border-l border-white/10 bg-black/70 shadow-2xl backdrop-blur-xl transition-all duration-500 ease-out ${
            selected
              ? "translate-x-0 opacity-100"
              : "pointer-events-none translate-x-full opacity-0"
          }`}
        >
          <button
            type="button"
            onClick={() => setSelected(null)}
            aria-label="Закрити картку місця"
            className="absolute right-4 top-4 z-30 text-white/60 transition hover:text-white"
          >
            <X size={20} />
          </button>

          {selected && (
            <>
              <div className="relative h-44 w-full overflow-hidden">
                {selected.images?.[0] ? (
                  <>
                    <Image
                      src={selected.images[0]}
                      alt={selected.title}
                      fill
                      sizes="360px"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  </>
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-white/5">
                    <MapPin size={40} className="text-white/20" />
                  </div>
                )}
              </div>

              <div className="animate-fadeIn space-y-5 p-6">
                <div>
                  <span
                    className="inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-widest text-white"
                    style={{ backgroundColor: getColor(selected.type) }}
                  >
                    {selected.type || "Локація"}
                  </span>
                  <h2 className="mt-3 text-2xl font-bold leading-tight text-white">
                    {selected.title}
                  </h2>
                  {selected.subtitle && (
                    <p className="mt-1 text-sm italic text-white/60">
                      {selected.subtitle}
                    </p>
                  )}
                </div>

                {selected.description && (
                  <p className="text-sm leading-relaxed text-white/80">
                    {selected.description}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: "Рік", value: selected.yearBuilt || "—" },
                    { label: "Статус", value: selected.status || "—" },
                    { label: "Тип", value: selected.type || "—" },
                    { label: "Вхід", value: selected.visiting || "—" },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-white/10 bg-white/5 p-3"
                    >
                      <p className="text-[11px] uppercase tracking-wide text-white/40">
                        {item.label}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-white">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="space-y-3 text-sm text-white/70">
                  {selected.address && (
                    <div className="flex items-start gap-2">
                      <MapPin
                        size={16}
                        className="mt-0.5 shrink-0 text-red-400"
                      />
                      <span>{selected.address}</span>
                    </div>
                  )}
                  {selected.openingHours && (
                    <div className="flex items-start gap-2">
                      <Clock
                        size={16}
                        className="mt-0.5 shrink-0 text-yellow-300"
                      />
                      <span>{selected.openingHours}</span>
                    </div>
                  )}
                  {selected.phone && (
                    <div className="flex items-center gap-2">
                      <Phone size={16} className="shrink-0 text-green-400" />
                      <span>{selected.phone}</span>
                    </div>
                  )}
                  {websiteHref && (
                    <div className="flex items-center gap-2">
                      <Globe size={16} className="shrink-0 text-blue-400" />
                      <a
                        href={websiteHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:text-white"
                      >
                        {selected.website}
                      </a>
                    </div>
                  )}
                </div>

                {selected.tags && selected.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {selected.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-white/10 bg-white/10 px-2 py-1 text-xs text-white/60"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </aside>

        {/* ПОРОЖНІЙ СТАН */}
        {filtered.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-white/40">
            Нічого не знайдено
          </div>
        )}
      </div>
    </div>
  );
}