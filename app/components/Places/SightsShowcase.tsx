"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { Place } from "./placeCard"; // перевірте шлях

export default function SightsShowcase({ Places }: { Places: Place[] }) {
  const [active, setActive] = useState(0);
  const items = Places.slice(0, 5);

  if (items.length === 0) return null;

  return (
    <section className="relative isolate overflow-hidden bg-(--bg-gradient) px-4 py-12 sm:px-8 sm:py-16 lg:px-12">
      {/* тепле сяйво */}
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-40 left-1/2 -z-10 h-80 w-[90vw] -translate-x-1/2 rounded-full bg-(--accent)/20 blur-3xl"
      />

      <h2 className="mb-8 font-['Playfair_Display'] text-4xl font-bold text-(--ink) sm:text-5xl">
        Визначні <span className="italic text-(--accent)">місця</span>
      </h2>

      <div className="flex flex-col gap-2 md:h-[520px] md:flex-row">
        {items.map((item, index) => {
          const isActive = index === active;

          return (
            <article
              key={item.id}
              onPointerEnter={(e) => e.pointerType === "mouse" && setActive(index)}
              className={`relative min-w-0 shrink-0 overflow-hidden rounded-2xl bg-(--ink) transition-[flex-grow,height] duration-700 ease-[cubic-bezier(0.34,1.3,0.64,1)] motion-reduce:transition-none md:h-full md:shrink md:basis-0 ${
                isActive ? "h-[420px] md:grow-[5]" : "h-20 md:grow"
              }`}
            >
              {item.images?.[0] && (
                <Image
                  src={item.images[0]}
                  alt={item.title}
                  fill
                  sizes="(min-width: 768px) 60vw, 100vw"
                  className={`object-cover transition-all duration-[1400ms] ${
                    isActive ? "scale-100" : "scale-125 brightness-75 sepia-[0.6]"
                  }`}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-(--ink) via-(--ink)/20 to-transparent" />

              {/* Номер */}
              <span className="absolute right-4 top-3 font-['Playfair_Display'] text-4xl italic text-white/80">
                {String(index + 1).padStart(2, "0")}
              </span>

              {/* Згорнута панель */}
              {!isActive && (
                <button
                  type="button"
                  onClick={() => setActive(index)}
                  onFocus={() => setActive(index)}
                  className="absolute inset-0 z-10 flex cursor-pointer items-end justify-start p-5 md:justify-center"
                >
                  <span className="truncate font-['Playfair_Display'] text-lg font-bold text-white md:max-h-[380px] md:rotate-180 md:[writing-mode:vertical-rl]">
                    {item.title}
                  </span>
                </button>
              )}

              {/* Розгорнутий контент */}
              <div
                className={`absolute inset-x-0 bottom-0 p-6 transition-all md:p-8 ${
                  isActive
                    ? "visible translate-y-0 opacity-100 delay-200 duration-500"
                    : "invisible translate-y-8 opacity-0 duration-150"
                }`}
              >
                <span className="rounded-full bg-(--accent) px-3 py-1 text-xs font-bold uppercase tracking-widest text-white">
                  {item.type}
                </span>
                <h3 className="mt-3 font-['Playfair_Display'] text-3xl font-bold text-white md:text-5xl">
                  {item.title}
                </h3>
                <p className="mt-3 line-clamp-3 max-w-xl text-white/80">
                  {item.description}
                </p>
                <Link
                  href={`/site/PlacePage/${item.id}`}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-(--paper-r) px-5 py-2.5 text-sm font-bold text-(--ink) transition-all hover:gap-4"
                >
                  Детальніше <span>→</span>
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}