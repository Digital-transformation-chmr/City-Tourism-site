import prisma from "@/app/lib/prisma";
import SelectTableClient from "./select-table-client";

export default async function SelectPage({
  searchParams,
}: {
  searchParams: { page?: string };
}) {
  const page = Math.max(1, Number(searchParams.page || 1));
  const limit = 20;
  const skip = (page - 1) * limit;

  const [places, total] = await Promise.all([
    prisma.place.findMany({
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      select: {
        id: true,
        title: true,
        subtitle: true,
        type: true,
      },
    }),
    prisma.place.count(),
  ]);

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="min-h-screen bg-[var(--paper-l)] text-[var(--ink)]">
      <div className="mx-auto max-w-[1440px] px-5 py-7 sm:px-8 lg:px-10">
        <header className="mb-7 border-b border-black/10 pb-6">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-[var(--accent)]">
            Адміністративна панель
          </p>

          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl lg:text-4xl">
            Місця
          </h1>

          <p className="mt-2 text-sm text-black/60 sm:text-base">
            Перегляд, вибір та керування туристичними локаціями
          </p>
        </header>

        <SelectTableClient
          places={places}
          page={page}
          totalPages={totalPages}
        />
      </div>
    </div>
  );
}