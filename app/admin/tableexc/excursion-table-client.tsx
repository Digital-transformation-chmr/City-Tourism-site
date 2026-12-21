"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Pencil,
  Trash2,
} from "lucide-react";

type ExcursionRow = {
  id: number;
  title: string;
  subtitle: string | null;
  slug: string;
  duration: number;
  status: string;
};

export default function ExcursionTableClient({
  excursions,
  page,
  totalPages,
  total,
}: {
  excursions: ExcursionRow[];
  page: number;
  totalPages: number;
  total: number;
}) {
  const router = useRouter();

  const [deletingId, setDeletingId] = useState<number | null>(null);

  const goToPage = (nextPage: number) => {
    router.push(`/admin/tableexc?page=${nextPage}`);
  };

  const handleDelete = async (
    event: React.MouseEvent<HTMLButtonElement>,
    id: number,
    title: string
  ) => {
    event.stopPropagation();

    const confirmed = confirm(
      `Видалити екскурсію «${title}»? Цю дію неможливо скасувати.`
    );

    if (!confirmed) return;

    setDeletingId(id);

    try {
      const response = await fetch(`/api/excursions/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(
          data?.error || "Не вдалося видалити екскурсію"
        );
      }

      router.refresh();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Сталася помилка"
      );
    } finally {
      setDeletingId(null);
    }
  };

  const statusLabel = (status: string) => {
    switch (status) {
      case "published":
        return "Опублікована";
      case "draft":
        return "Чернетка";
      default:
        return status || "—";
    }
  };

  return (
    <div className="space-y-4">
      {/* Інформація */}
      <div className="flex items-center justify-between text-xs tabular-nums text-[var(--ink)]/55 sm:text-sm">
        <span>Усього екскурсій: {total}</span>

        <span>
          Сторінка {page} з {totalPages}
        </span>
      </div>

      {/* Таблиця */}
      <div className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead className="border-b border-black/10 bg-[var(--paper-l)]/70 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink)]/50">
              <tr>
                <th className="px-5 py-3.5 font-semibold">
                  Назва
                </th>

                <th className="px-5 py-3.5 font-semibold">
                  Slug
                </th>

                <th className="px-5 py-3.5 font-semibold">
                  Тривалість
                </th>

                <th className="px-5 py-3.5 font-semibold">
                  Статус
                </th>

                <th className="px-5 py-3.5 text-right font-semibold">
                  Дії
                </th>
              </tr>
            </thead>

            <tbody>
              {excursions.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-14 text-center text-sm text-[var(--ink)]/55"
                  >
                    Екскурсій поки немає.
                    <a
                      href="/admin/excursions"
                      className="ml-1.5 font-semibold text-[var(--accent)] hover:underline"
                    >
                      Створити першу
                    </a>
                  </td>
                </tr>
              ) : (
                excursions.map((excursion) => (
                  <tr
                    key={excursion.id}
                    onClick={() =>
                      router.push(
                        `/admin/excursions/${excursion.id}`
                      )
                    }
                    className="cursor-pointer border-t border-black/10 transition-colors hover:bg-[var(--paper-l)]/65"
                  >
                    <td className="px-5 py-4">
                      <div className="text-sm font-semibold text-[var(--ink)]">
                        {excursion.title}
                      </div>

                      <div className="mt-0.5 max-w-sm truncate text-xs text-[var(--ink)]/55 sm:text-sm">
                        {excursion.subtitle ||
                          "Без підзаголовка"}
                      </div>
                    </td>

                    <td className="px-5 py-4 font-mono text-xs text-[var(--ink)]/60">
                      {excursion.slug}
                    </td>

                    <td className="px-5 py-4 text-sm tabular-nums text-[var(--ink)]/75">
                      {excursion.duration} хв
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${
                          excursion.status === "published"
                            ? "border-green-500/30 bg-green-500/10 text-green-800"
                            : "border-yellow-500/30 bg-yellow-500/10 text-yellow-800"
                        }`}
                      >
                        {statusLabel(excursion.status)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        {/* Редагувати */}
                        <button
                          type="button"
                          title="Редагувати"
                          onClick={(event) => {
                            event.stopPropagation();

                            router.push(
                              `/admin/excursions/${excursion.id}`
                            );
                          }}
                          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-black/12 bg-[var(--paper-l)]/60 text-[var(--ink)]/70 transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                        >
                          <Pencil size={15} />
                        </button>

                        {/* Видалити */}
                        <button
                          type="button"
                          title="Видалити"
                          disabled={deletingId === excursion.id}
                          onClick={(event) =>
                            handleDelete(
                              event,
                              excursion.id,
                              excursion.title
                            )
                          }
                          className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-red-500/25 bg-red-500/[0.05] px-3 text-xs font-medium text-red-700 transition-colors hover:border-red-500/40 hover:bg-red-500/10 disabled:cursor-wait disabled:opacity-50"
                        >
                          <Trash2 size={14} />

                          {deletingId === excursion.id
                            ? "..."
                            : "Видалити"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Пагінація */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => goToPage(page - 1)}
          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border border-black/12 bg-white px-3 text-xs font-medium tabular-nums text-[var(--ink)]/75 transition-colors hover:bg-[var(--paper-l)] disabled:cursor-not-allowed disabled:opacity-35 sm:text-sm"
        >
          <ArrowLeft size={14} />
          Назад
        </button>

        {Array.from(
          { length: totalPages },
          (_, index) => index + 1
        ).map((number) => (
          <button
            type="button"
            key={number}
            onClick={() => goToPage(number)}
            className={`h-9 min-w-9 cursor-pointer rounded-xl border px-3 text-xs font-medium tabular-nums transition-colors sm:text-sm ${
              number === page
                ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                : "border-black/12 bg-white text-[var(--ink)]/75 hover:bg-[var(--paper-l)]"
            }`}
          >
            {number}
          </button>
        ))}

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => goToPage(page + 1)}
          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border border-black/12 bg-white px-3 text-xs font-medium tabular-nums text-[var(--ink)]/75 transition-colors hover:bg-[var(--paper-l)] disabled:cursor-not-allowed disabled:opacity-35 sm:text-sm"
        >
          Далі
          <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}