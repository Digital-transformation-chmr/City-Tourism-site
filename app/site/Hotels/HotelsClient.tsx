"use client";

import { useEffect, useMemo, useState } from "react";
import type { Place } from "../../components/Places/placeCard";
import PlaceCardsGrid from "../../components/Places/hotelCardsGrid";

export default function HotelsClient() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const res = await fetch("/api/places");
        if (!res.ok) {
          throw new Error("Не вдалося завантажити список готелів");
        }

        const data = await res.json();
        if (!active || !Array.isArray(data)) return;

        const hotels = data.filter((p: Place) =>
          p.type?.includes("Готель")
        );

        setPlaces(hotels);
      } catch (error) {
        console.error("Помилка завантаження готелів:", error);
      }
    };

    load();

    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return places;

    return places.filter((p) =>
      p.title.toLowerCase().includes(query)
    );
  }, [places, search]);

  return (
    <div className="min-h-screen">
      {/* HERO */}
      <div className="relative overflow-hidden bg-black/10">
        <div className="absolute bottom-0 left-0 top-0 w-1 bg-[var(--accent)] opacity-80" />

        <div className="flex flex-col items-start justify-around px-12 py-20">
          <label htmlFor="hotels-search" className="sr-only">
            Пошук готелю за назвою
          </label>
          <input
            id="hotels-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Пошук готелю..."
            className="mt-6 w-full max-w-md rounded border border-white/10 bg-black/30 px-4 py-2 text-white"
          />

          <h1 className="mt-10 max-w-xl text-5xl font-bold leading-tight text-[var(--text-light)]">
            <span className="italic text-[var(--accent)]">Готелі</span>
          </h1>
        </div>
      </div>

      {/* GRID */}
      <div className="mx-2 px-6 py-8 sm:px-10">
        <div className="mb-6 flex items-center justify-between border-b border-white/10 pb-4">
          <p className="text-sm uppercase tracking-wide text-[var(--gray-text)]">
            Готелі: {filtered.length}
          </p>
        </div>

        <PlaceCardsGrid Places={filtered} />
      </div>
    </div>
  );
}