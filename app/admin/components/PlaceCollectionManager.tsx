
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Place = {
  id: number;
  title: string;
  subtitle?: string | null;
  address?: string | null;
  images?: string[] | null;
};

type CollectionItem = {
  id: number;
  placeId: number;
  order?: number;
  place: Place;
};

type Props = {
  endpoint: string;
  sectionNumber: string;
  title: string;
  description: string;
};

export default function PlaceCollectionManager({
  endpoint,
  sectionNumber,
  title,
  description,
}: Props) {
  const [items, setItems] = useState<CollectionItem[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);

  const [loading, setLoading] = useState(true);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const loadItems = useCallback(async () => {
    try {
      setLoading(true);

      const res = await fetch(endpoint, {
        cache: "no-store",
      });

      if (!res.ok) throw new Error("Не вдалося завантажити список");

      const data = await res.json();

      const result = Array.isArray(data)
        ? data
        : data.items ?? data.records ?? [];

      setItems(result);
    } catch (error) {
      console.error(error);
      alert("Помилка завантаження списку");
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const openModal = async () => {
    setModalOpen(true);
    setSearch("");
    setSelectedIds([]);
    setPlacesLoading(true);

    try {
      const res = await fetch("/api/places", {
        cache: "no-store",
      });

      if (!res.ok) throw new Error("Не вдалося завантажити місця");

      const data = await res.json();

      setPlaces(Array.isArray(data) ? data : data.places ?? []);
    } catch (error) {
      console.error(error);
      alert("Помилка завантаження місць");
    } finally {
      setPlacesLoading(false);
    }
  };

  const existingPlaceIds = useMemo(
    () => new Set(items.map((item) => item.placeId)),
    [items]
  );

  const filteredPlaces = useMemo(() => {
    const query = search.toLowerCase().trim();

    return places.filter((place) => {
      const matchesSearch =
        place.title.toLowerCase().includes(query) ||
        (place.address ?? "").toLowerCase().includes(query);

      return matchesSearch && !existingPlaceIds.has(place.id);
    });
  }, [places, search, existingPlaceIds]);

  const togglePlace = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((itemId) => itemId !== id)
        : [...prev, id]
    );
  };

  const addPlaces = async () => {
    if (!selectedIds.length || saving) return;

    setSaving(true);

    try {
      for (const placeId of selectedIds) {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ placeId }),
        });

        if (!res.ok) {
          throw new Error(await res.text());
        }
      }

      setModalOpen(false);
      setSelectedIds([]);
      await loadItems();
    } catch (error) {
      console.error(error);
      alert("Не вдалося додати всі місця. Онови список і перевір результат.");
      await loadItems();
    } finally {
      setSaving(false);
    }
  };

  const deleteItem = async (item: CollectionItem) => {
    if (
      !confirm(
        `Видалити «${item.place.title}» із цієї добірки?`
      )
    ) {
      return;
    }

    setDeletingId(item.id);

    try {
      const res = await fetch(`${endpoint}/${item.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      setItems((prev) => prev.filter((entry) => entry.id !== item.id));
    } catch (error) {
      console.error(error);
      alert("Не вдалося видалити місце");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="collection-admin min-h-screen px-5 py-10 text-[#ede8dc] md:px-10">
      <div className="mx-auto max-w-7xl space-y-9">

        {/* HEADER */}
        <header className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-[#C94B35]">
              Administration / Collections
            </p>

            <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">
              {title}
            </h1>

            <p className="mt-3 text-sm text-[#92959c]">
              {description}
            </p>
          </div>

          <button
            type="button"
            onClick={openModal}
            className="flex items-center justify-center gap-3 bg-[#C94B35] px-7 py-4 text-sm font-semibold text-white transition hover:bg-[#dc5b43]"
          >
            <span className="text-xl leading-none">+</span>
            Add
          </button>
        </header>

        {/* STATISTICS */}
        <div className="flex items-center justify-between border-y border-white/[0.08] py-5">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#777c85]">
              {sectionNumber} / Collection
            </p>

            <p className="mt-2 text-2xl font-semibold">
              {items.length}
              <span className="ml-2 text-sm font-normal text-[#92959c]">
                місць додано
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={loadItems}
            disabled={loading}
            className="border border-white/10 px-4 py-2 text-sm text-[#c6c5c0] transition hover:bg-white/[0.05] disabled:opacity-40"
          >
            Оновити список
          </button>
        </div>

        {/* LIST */}
        {loading ? (
          <div className="py-24 text-center text-sm text-[#92959c]">
            Завантаження списку...
          </div>
        ) : items.length === 0 ? (
          <div className="border border-dashed border-white/15 bg-white/[0.02] py-24 text-center">
            <div className="mb-4 text-5xl font-light text-[#C94B35]">
              +
            </div>

            <h2 className="text-xl font-semibold">
              Список поки порожній
            </h2>

            <p className="mt-2 text-sm text-[#92959c]">
              Натисни Add, щоб вибрати місця з бази даних.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item, index) => (
              <div
                key={item.id}
                className="group flex items-center gap-4 border border-white/[0.07] bg-[#202329] p-3 transition hover:border-white/[0.15] md:gap-6 md:p-4"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#C94B35]/10 text-sm font-semibold text-[#d96c57]">
                  {String(index + 1).padStart(2, "0")}
                </div>

                {item.place.images?.[0] ? (
                  <img
                    src={item.place.images[0]}
                    alt={item.place.title}
                    className="h-16 w-24 shrink-0 object-cover md:h-20 md:w-32"
                  />
                ) : (
                  <div className="flex h-16 w-24 shrink-0 items-center justify-center bg-[#292d34] text-2xl text-white/20 md:h-20 md:w-32">
                    ⌖
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-semibold text-[#ede8dc] md:text-lg">
                    {item.place.title}
                  </h3>

                  {item.place.subtitle && (
                    <p className="mt-1 truncate text-sm text-[#92959c]">
                      {item.place.subtitle}
                    </p>
                  )}

                  {item.place.address && (
                    <p className="mt-1 truncate text-xs text-[#777c85]">
                      {item.place.address}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => deleteItem(item)}
                  disabled={deletingId === item.id}
                  title="Видалити зі списку"
                  className="flex h-10 w-10 shrink-0 items-center justify-center border border-red-500/15 text-xl text-red-400 transition hover:bg-red-500/10 disabled:opacity-40"
                >
                  {deletingId === item.id ? "…" : "×"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* PLACE SELECTOR MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => !saving && setModalOpen(false)}
        >
          <div
            className="relative flex w-full max-w-6xl flex-col overflow-hidden border border-white/10 bg-[#202329] shadow-2xl"
            style={{ height: "min(850px, 90vh)" }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* MODAL HEADER */}
            <div className="border-b border-white/[0.08] p-6 md:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#C94B35]">
                    Place selector
                  </p>

                  <h2 className="mt-2 text-2xl font-semibold md:text-3xl">
                    Вибір місць
                  </h2>

                  <p className="mt-2 text-sm text-[#92959c]">
                    Вибери місця, які потрібно додати до добірки.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center border border-white/10 text-xl text-[#92959c] transition hover:bg-white/[0.07] hover:text-white disabled:opacity-40"
                >
                  ×
                </button>
              </div>

              {/* SEARCH */}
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
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Пошук місця..."
                  className="w-full border border-white/10 bg-[#191c21] py-4 pl-12 pr-4 text-[#ede8dc] outline-none transition placeholder:text-[#686d76] focus:border-[#C94B35]"
                />
              </div>

              <div className="mt-4 flex items-center justify-between">
                <span className="text-sm text-[#92959c]">
                  Доступно: {filteredPlaces.length}
                </span>

                <span className="text-sm text-[#ede8dc]">
                  Вибрано:{" "}
                  <span className="font-semibold text-[#d96c57]">
                    {selectedIds.length}
                  </span>
                </span>
              </div>
            </div>

            {/* PLACES GRID */}
            <div className="flex-1 overflow-y-auto bg-[#191c21] p-6 md:p-8">
              {placesLoading ? (
                <div className="flex h-full items-center justify-center text-sm text-[#92959c]">
                  Завантаження місць...
                </div>
              ) : filteredPlaces.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-[#92959c]">
                  {search
                    ? "Місць за таким запитом не знайдено"
                    : "Усі доступні місця вже додані"}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {filteredPlaces.map((place) => {
                    const selected = selectedIds.includes(place.id);

                    return (
                      <button
                        key={place.id}
                        type="button"
                        onClick={() => togglePlace(place.id)}
                        aria-pressed={selected}
                        className={`group relative aspect-square overflow-hidden border transition-all duration-200 ${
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
                            <span className="text-4xl text-white/20">⌖</span>
                          </div>
                        )}

                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/10" />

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

            {/* MODAL FOOTER */}
            <div className="flex flex-col gap-4 border-t border-white/[0.08] bg-[#202329] p-5 md:flex-row md:items-center md:justify-between md:px-8">
              <div>
                <p className="text-sm font-semibold">
                  {selectedIds.length} місць вибрано
                </p>

                <p className="mt-1 text-xs text-[#777c85]">
                  Можна вибрати декілька місць одночасно.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="border border-white/10 px-5 py-3 text-sm text-[#c6c5c0] transition hover:bg-white/[0.06] disabled:opacity-40"
                >
                  Скасувати
                </button>

                <button
                  type="button"
                  disabled={saving || selectedIds.length === 0}
                  onClick={addPlaces}
                  className="bg-[#C94B35] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#dc5b43] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {saving ? "Додавання..." : "Додати вибрані"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        .collection-admin {
          background:
            radial-gradient(
              ellipse at 50% 0%,
              rgba(201, 75, 53, 0.055),
              transparent 48%
            ),
            #17191d;
        }

        .collection-admin * {
          scrollbar-width: thin;
          scrollbar-color: #454950 transparent;
        }

        .collection-admin *::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }

        .collection-admin *::-webkit-scrollbar-thumb {
          background: #454950;
          border-radius: 10px;
        }

        .collection-admin button {
          -webkit-tap-highlight-color: transparent;
        }
      `}</style>
    </div>
  );
}
