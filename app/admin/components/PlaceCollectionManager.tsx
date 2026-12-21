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
    <div className="collection-admin min-h-screen bg-[var(--paper-l)] text-[var(--ink)]">
      <div className="mx-auto max-w-[1440px] space-y-6 px-5 py-7 sm:px-8 lg:px-10">
        {/* HEADER */}
        <header className="flex flex-col gap-4 border-b border-black/10 pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-[var(--accent)]">
              Адміністративна панель · Добірки
            </p>

            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl lg:text-4xl">
              {title}
            </h1>

            <p className="mt-2 text-sm text-black/60 sm:text-base">
              {description}
            </p>
          </div>

          <button
            type="button"
            onClick={openModal}
            className="inline-flex w-fit cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:brightness-110"
          >
            <span className="text-base leading-none">+</span>
            Add
          </button>
        </header>

        {/* STATISTICS */}
        <div className="flex flex-col gap-3 rounded-2xl border border-black/10 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] tabular-nums text-black/45">
              {sectionNumber} / Добірка
            </p>

            <p className="mt-1 text-xl font-bold tabular-nums text-[var(--ink)] sm:text-2xl">
              {items.length}
              <span className="ml-2 text-xs font-normal text-black/55 sm:text-sm">
                місць додано
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={loadItems}
            disabled={loading}
            className="inline-flex w-fit cursor-pointer items-center justify-center rounded-xl border border-black/12 bg-[var(--paper-l)] px-4 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:border-black/25 hover:bg-black/[0.03] disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
          >
            Оновити список
          </button>
        </div>

        {/* LIST */}
        {loading ? (
          <div className="rounded-2xl border border-black/10 bg-white py-20 text-center text-sm text-black/55 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            Завантаження списку...
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-black/15 bg-white py-20 text-center shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-black/10 bg-[var(--paper-l)] text-2xl font-semibold text-[var(--accent)]">
              +
            </div>

            <h2 className="text-lg font-bold text-[var(--ink)]">
              Список поки порожній
            </h2>

            <p className="mt-1.5 text-sm text-black/55">
              Натисни Add, щоб вибрати місця з бази даних.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {items.map((item, index) => (
              <div
                key={item.id}
                className="flex items-center gap-3.5 rounded-2xl border border-black/10 bg-white p-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:border-black/20 md:gap-5 md:p-4"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-black/10 bg-[var(--paper-l)] text-xs font-bold tabular-nums text-[var(--ink)]">
                  {String(index + 1).padStart(2, "0")}
                </div>

                {item.place.images?.[0] ? (
                  <img
                    src={item.place.images[0]}
                    alt={item.place.title}
                    className="h-14 w-20 shrink-0 rounded-xl border border-black/10 object-cover md:h-16 md:w-24"
                  />
                ) : (
                  <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-xl border border-black/10 bg-[var(--paper-l)] text-xl text-black/30 md:h-16 md:w-24">
                    ⌖
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold text-[var(--ink)] md:text-base">
                    {item.place.title}
                  </h3>

                  {item.place.subtitle && (
                    <p className="mt-0.5 truncate text-xs text-black/60 md:text-sm">
                      {item.place.subtitle}
                    </p>
                  )}

                  {item.place.address && (
                    <p className="mt-0.5 truncate text-xs text-black/45">
                      {item.place.address}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => deleteItem(item)}
                  disabled={deletingId === item.id}
                  title="Видалити зі списку"
                  aria-label="Видалити зі списку"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-red-500/25 bg-red-500/[0.05] text-lg leading-none font-medium text-red-700 transition-colors hover:border-red-500/40 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-40"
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
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px] sm:p-6"
          onClick={() => !saving && setModalOpen(false)}
        >
          <div
            className="relative flex w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-black/12 bg-[var(--paper-l)] text-[var(--ink)] shadow-xl"
            style={{ height: "min(850px, 90vh)" }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* MODAL HEADER */}
            <div className="border-b border-black/10 bg-white p-5 md:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                    Вибір місць
                  </p>

                  <h2 className="mt-1 text-xl font-bold tracking-tight md:text-2xl">
                    Вибір місць
                  </h2>

                  <p className="mt-1 text-sm text-black/60">
                    Вибери місця, які потрібно додати до добірки.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  aria-label="Закрити"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-black/10 bg-[var(--paper-l)] text-lg leading-none text-black/60 transition hover:bg-black/[0.04] hover:text-[var(--ink)] disabled:opacity-40"
                >
                  ×
                </button>
              </div>

              {/* SEARCH */}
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
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Пошук місця..."
                  className="w-full rounded-xl border border-black/12 bg-[var(--paper-l)]/70 py-2.5 pl-10 pr-4 text-sm text-[var(--ink)] outline-none transition-colors placeholder:text-black/40 focus:border-[var(--accent)] focus:bg-white"
                />
              </div>

              <div className="mt-3.5 flex items-center justify-between text-xs tabular-nums sm:text-sm">
                <span className="text-black/55">
                  Доступно: {filteredPlaces.length}
                </span>

                <span className="font-medium text-[var(--ink)]">
                  Вибрано:{" "}
                  <span className="font-bold text-[var(--accent)]">
                    {selectedIds.length}
                  </span>
                </span>
              </div>
            </div>

            {/* PLACES GRID */}
            <div className="flex-1 overflow-y-auto bg-[var(--paper-l)] p-5 md:p-6">
              {placesLoading ? (
                <div className="flex h-full items-center justify-center text-sm text-black/55">
                  Завантаження місць...
                </div>
              ) : filteredPlaces.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-black/55">
                  {search
                    ? "Місць за таким запитом не знайдено"
                    : "Усі доступні місця вже додані"}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {filteredPlaces.map((place) => {
                    const selected = selectedIds.includes(place.id);

                    return (
                      <button
                        key={place.id}
                        type="button"
                        onClick={() => togglePlace(place.id)}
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
                            <span className="text-3xl text-black/25">⌖</span>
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

            {/* MODAL FOOTER */}
            <div className="flex flex-col gap-3 border-t border-black/10 bg-white p-4 md:flex-row md:items-center md:justify-between md:px-6">
              <div>
                <p className="text-sm font-semibold tabular-nums text-[var(--ink)]">
                  {selectedIds.length} місць вибрано
                </p>

                <p className="mt-0.5 text-xs text-black/50">
                  Можна вибрати декілька місць одночасно.
                </p>
              </div>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="cursor-pointer rounded-xl border border-black/12 bg-[var(--paper-l)] px-4 py-2 text-sm font-medium text-black/75 transition-colors hover:bg-black/[0.04] disabled:opacity-40"
                >
                  Скасувати
                </button>

                <button
                  type="button"
                  disabled={saving || selectedIds.length === 0}
                  onClick={addPlaces}
                  className="cursor-pointer rounded-xl bg-[var(--accent)] px-5 py-2 text-sm font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {saving ? "Додавання..." : "Додати вибрані"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        .collection-admin * {
          scrollbar-width: thin;
          scrollbar-color: rgba(0, 0, 0, 0.2) transparent;
        }

        .collection-admin *::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }

        .collection-admin *::-webkit-scrollbar-thumb {
          background: rgba(0, 0, 0, 0.2);
          border-radius: 9999px;
        }

        .collection-admin button {
          -webkit-tap-highlight-color: transparent;
        }
      `}</style>
    </div>
  );
}