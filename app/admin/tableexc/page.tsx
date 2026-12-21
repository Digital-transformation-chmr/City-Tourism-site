import prisma from "@/app/lib/prisma";
import ExcursionTableClient from "./excursion-table-client";

const PAGE_SIZE = 20;

export default async function TableExcPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await searchParams;

  const requestedPage = Number(params.page || 1);
  const page = Number.isFinite(requestedPage)
    ? Math.max(1, Math.floor(requestedPage))
    : 1;

  const total = await prisma.excursion.count();
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const excursions = await prisma.excursion.findMany({
    orderBy: { createdAt: "desc" },
    skip: (safePage - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: {
      id: true,
      title: true,
      subtitle: true,
      slug: true,
      duration: true,
      status: true,
    },
  });

  return (
    <div className="min-h-screen bg-[var(--paper-l)] text-[var(--ink)]">
      <div className="mx-auto max-w-[1440px] px-5 py-7 sm:px-8 lg:px-10">
        <header className="mb-7 flex flex-col gap-4 border-b border-black/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-[var(--accent)]">
              Адміністративна панель
            </p>

            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl lg:text-4xl">
              Екскурсії
            </h1>

            <p className="mt-2 text-sm text-black/60 sm:text-base">
              Перегляд, створення, редагування та видалення маршрутів
            </p>
          </div>

          <a
            href="/admin/excursions"
            className="inline-flex w-fit items-center justify-center rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:brightness-110"
          >
            + Створити екскурсію
          </a>
        </header>

        <ExcursionTableClient
          excursions={excursions}
          page={safePage}
          totalPages={totalPages}
          total={total}
        />
      </div>
    </div>
  );
}