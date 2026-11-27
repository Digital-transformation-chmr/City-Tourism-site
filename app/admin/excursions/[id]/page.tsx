
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import AdminExcursionPage, { Excursion } from "../page";

export default function EditExcursionById() {
  const params = useParams();
  const id = params.id as string;

  const [excursion, setExcursion] = useState<Excursion | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;

    let cancelled = false;

    async function loadExcursion() {
      try {
        setLoading(true);
        setError("");

        const res = await fetch(`/api/excursions/${id}`, {
          cache: "no-store",
        });

        if (!res.ok) {
          throw new Error("Не вдалося завантажити екскурсію");
        }

        const data = await res.json();

        if (cancelled) return;

        setExcursion({
          ...data,
          duration: Number(data.duration) || 120,
          placeIds: Array.isArray(data.placeIds)
            ? data.placeIds.map(Number)
            : [],
          path: data.path ?? null,
          isLoop: Boolean(data.isLoop),
          routeUpdatedAt: data.routeUpdatedAt ?? null,
        });
      } catch (err) {
        console.error(err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Сталася помилка завантаження"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadExcursion();

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-white/60">
        Завантаження екскурсії...
      </div>
    );
  }

  if (error || !excursion) {
    return (
      <div className="p-10 text-center text-white/70">
        <p>{error || "Екскурсію не знайдено"}</p>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-5 rounded-xl border border-white/15 px-5 py-3 transition hover:bg-white/10"
        >
          Спробувати ще раз
        </button>
      </div>
    );
  }

  return <AdminExcursionPage initialData={excursion} />;
}
