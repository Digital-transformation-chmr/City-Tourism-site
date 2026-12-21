"use client";

import { useRouter } from "next/navigation";

type Place = {
  id: number;
  title: string;
  subtitle: string;
  type: string;
};

export default function SelectTableClient({
  places,
  page,
  totalPages,
}: {
  places: Place[];
  page: number;
  totalPages: number;
}) {
  const router = useRouter();

  const goToPage = (p: number) => {
    router.push(`/admin/select?page=${p}`);
  };

  const handleDelete = async (
    e: React.MouseEvent,
    id: number
  ) => {
    e.stopPropagation(); // ⚠️ щоб не відкривав edit

    const ok = confirm("Delete this place?");
    if (!ok) return;

    await fetch(`/api/places/${id}`, {
      method: "DELETE",
    });

    router.refresh();
  };

  return (
    <div className="space-y-4">
      {/* TABLE */}
      <div className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left">
            <thead className="border-b border-black/10 bg-[var(--paper-l)]/70 text-[11px] font-semibold uppercase tracking-[0.12em] text-black/50">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Title</th>
                <th className="px-5 py-3.5 font-semibold">Subtitle</th>
                <th className="px-5 py-3.5 font-semibold">Type</th>
                <th className="px-5 py-3.5 text-right font-semibold">
                  Action
                </th>
              </tr>
            </thead>

            <tbody>
              {places.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-12 text-center text-sm text-black/55"
                  >
                    Місць поки немає.
                  </td>
                </tr>
              ) : (
                places.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() =>
                      router.push(`/admin/edit/${p.id}`)
                    }
                    className="cursor-pointer border-t border-black/10 transition-colors hover:bg-[var(--paper-l)]/65"
                  >
                    <td className="px-5 py-4 text-sm font-semibold text-[var(--ink)]">
                      {p.title}
                    </td>

                    <td className="px-5 py-4 text-sm text-black/60">
                      {p.subtitle}
                    </td>

                    <td className="px-5 py-4 text-sm text-black/75">
                      {p.type}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => handleDelete(e, p.id)}
                        className="cursor-pointer rounded-xl border border-red-500/25 bg-red-500/[0.05] px-3.5 py-1.5 text-xs font-medium text-red-700 transition-colors hover:border-red-500/40 hover:bg-red-500/10 sm:text-sm"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PAGINATION */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => goToPage(page - 1)}
          className="h-9 cursor-pointer rounded-xl border border-black/12 bg-white px-3.5 text-xs font-medium tabular-nums text-black/75 transition-colors hover:bg-[var(--paper-l)] disabled:cursor-not-allowed disabled:opacity-35 sm:text-sm"
        >
          Prev
        </button>

        {Array.from({ length: totalPages }).map((_, i) => {
          const p = i + 1;

          return (
            <button
              type="button"
              key={p}
              onClick={() => goToPage(p)}
              className={`h-9 min-w-9 cursor-pointer rounded-xl border px-3 text-xs font-medium tabular-nums transition-colors sm:text-sm ${
                p === page
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-black/12 bg-white text-black/75 hover:bg-[var(--paper-l)]"
              }`}
            >
              {p}
            </button>
          );
        })}

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => goToPage(page + 1)}
          className="h-9 cursor-pointer rounded-xl border border-black/12 bg-white px-3.5 text-xs font-medium tabular-nums text-black/75 transition-colors hover:bg-[var(--paper-l)] disabled:cursor-not-allowed disabled:opacity-35 sm:text-sm"
        >
          Next
        </button>
      </div>
    </div>
  );
}