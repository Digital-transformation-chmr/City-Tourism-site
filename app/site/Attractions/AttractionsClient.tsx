"use client";

import { useState, useEffect, useMemo } from "react";
import PlacePolaroidGrid, {
  PolaroidPagination,
} from "@/app/components/Places/placePolaroidCard";
import { Place } from "../../components/Places/placeCard";
import CameraHero from "./Camerahero";

const PAGE_SIZE = 9;

export default function AttractionsClient() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const params = new URLSearchParams();
        params.append("exclude", "Готель,Кафе,Ресторан");

        if (search.trim()) {
          params.append("search", search.trim());
        }

        const res = await fetch(`/api/places?${params.toString()}`);
        if (!res.ok) {
          throw new Error("Помилка завантаження пам'яток");
        }

        const data = await res.json();
        if (active && Array.isArray(data)) {
          setPlaces(data);
          setPage(1);
        }
      } catch (error) {
        console.error("Помилка завантаження місць:", error);
      }
    };

    load();

    return () => {
      active = false;
    };
  }, [search]);

  const totalPages = Math.ceil(places.length / PAGE_SIZE);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return places.slice(start, start + PAGE_SIZE);
  }, [places, page]);

  return (
    <div className="relative min-h-screen pt-10 md:pt-0">
      <CameraHero places={places} />

      {/* HERO & SEARCH */}
      <div className="relative overflow-hidden bg-black/10" id="Pin-1">
        <div className="absolute bottom-0 left-0 top-0 w-1 bg-[var(--accent)]" />

        <div className="flex flex-col items-start px-12 py-20">
          <span className="mb-4 flex items-center gap-3 text-sm font-bold uppercase tracking-[0.25em] text-[var(--accent)]">
            <span className="inline-block h-px w-8 bg-[var(--accent)]" />
            Каталог
          </span>

          <h1 className="max-w-xl text-5xl font-bold leading-tight text-[var(--text-light)] sm:text-6xl">
            Пам&apos;ятки <span className="italic text-[var(--accent)]">міста</span>
          </h1>

          <p className="mt-4 max-w-md text-base text-[var(--gray-text)]">
            Відкрийте унікальні місця
          </p>

          <label htmlFor="attractions-search" className="sr-only">
            Пошук пам&apos;яток по назві або тегу
          </label>
          <input
            id="attractions-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Пошук по назві або тегу..."
            className="mt-6 w-full max-w-md rounded border border-white/10 bg-black/30 px-4 py-2 text-white"
          />
        </div>
      </div>

      <div className="mx-auto px-10 py-12">
        <PlacePolaroidGrid Places={paginated} />

        <PolaroidPagination
          page={page}
          totalPages={totalPages}
          onChange={setPage}
        />
      </div>
    </div>
  );
}