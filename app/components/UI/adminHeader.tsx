"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

export default function AdminHeader() {
  const router = useRouter();

  return (
    <header className="sticky top-0 z-40 flex h-14 w-full items-center border-b border-[var(--rule)] bg-[var(--paper-l)] px-4 sm:px-6">
      <button
        type="button"
        onClick={() => router.back()}
        className="flex cursor-pointer items-center gap-2 border border-transparent px-2.5 py-1.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--rule)] hover:bg-black/5"
      >
        <ArrowLeft size={16} />
        <span>Назад</span>
      </button>
    </header>
  );
}