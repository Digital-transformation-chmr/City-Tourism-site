"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Place } from "./placeCard";

gsap.registerPlugin(ScrollTrigger);

interface CatalogCardProps {
  item: Place;
  index: number;
}

export function CatalogPlaceCard({ item, index }: CatalogCardProps) {
  return (
    <article
      className="
        catalog-gsap-card
        group
        relative
        flex
        min-h-[380px]
        flex-col
        justify-end
        overflow-hidden
        rounded-xl
        border
        border-white/10
        bg-black
        opacity-0
        transition-all
        duration-500
        hover:-translate-y-1
        hover:border-white/25
        hover:shadow-[0_20px_45px_rgba(0,0,0,0.45)]
      "
    >
      {/* ФОТО */}
      {item.images?.[0] ? (
        <Image
          src={item.images[0]}
          alt={item.title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="
            object-cover
            transition-transform
            duration-700
            ease-out
            group-hover:scale-105
          "
        />
      ) : (
        <div className="absolute inset-0 bg-[#0b1624]" />
      )}

      {/* БАЗОВЕ ЗАТЕМНЕННЯ ДЛЯ ЧИТАБЕЛЬНОСТІ */}
      <div className="pointer-events-none absolute inset-0 bg-black/30 transition-colors duration-500 group-hover:bg-black/20" />

      {/* РАДІАЛЬНИЙ ГРАДІЄНТ ЗЛІВА ЗНИЗУ */}
      <div
        className="
          pointer-events-none
          absolute
          inset-0
          bg-[radial-gradient(ellipse_at_bottom_left,rgba(7,26,46,0.95)_0%,rgba(7,26,46,0.72)_45%,rgba(7,26,46,0.22)_75%,transparent_100%)]
        "
      />

      {/* НОМЕР */}
      <span
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          right-4
          top-3
          z-10
          text-4xl
          font-bold
          italic
          text-white/45
          transition-colors
          duration-300
          group-hover:text-white/80
        "
      >
        {String(index + 1).padStart(2, "0")}
      </span>

      {/* КОНТЕНТ */}
      <div className="relative z-10 flex flex-col p-6 md:p-7">
        <span className="text-xs font-semibold uppercase tracking-widest text-[#86b6e8] sm:text-sm">
          {item.type}
        </span>

        <h3 className="mt-1.5 text-2xl font-bold leading-tight text-white sm:text-3xl">
          {item.title}
        </h3>

        {item.subtitle && (
          <p className="mt-2 line-clamp-2 text-sm text-white/75 sm:text-base">
            {item.subtitle}
          </p>
        )}

        {item.description && (
          <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-white/90 sm:text-base">
            {item.description}
          </p>
        )}

        <Link
          href={`/site/PlacePage/${item.id}`}
          className="
            mt-5
            inline-flex
            w-fit
            items-center
            gap-2
            font-medium
            text-[#f28f88]
            transition-all
            duration-300
            group-hover:gap-3.5
          "
        >
          <span>Детальніше</span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}

interface PlaceCardsGridProps {
  Places: Place[];
}

export default function PlaceCardsGrid({ Places }: PlaceCardsGridProps) {
  const gridRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!Places.length) return;

      const cards = gsap.utils.toArray(".catalog-gsap-card");

      gsap.fromTo(
        cards,
        {
          opacity: 0,
          y: 36,
        },
        {
          opacity: 1,
          y: 0,
          duration: 0.6,
          stagger: 0.08,
          ease: "power3.out",
          force3D: true,
          clearProps: "transform",
          scrollTrigger: {
            trigger: gridRef.current,
            start: "top 88%",
            toggleActions: "play none none none",
          },
        }
      );
    },
    {
      scope: gridRef,
      dependencies: [Places],
      revertOnUpdate: true,
    }
  );

  if (!Places.length) {
    return (
      <div className="rounded-xl border border-white/10 bg-black/20 p-8 text-center text-sm text-[var(--gray-text)]">
        За вашим запитом нічого не знайдено.
      </div>
    );
  }

  return (
    <div
      ref={gridRef}
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Places.map((item, index) => (
        <CatalogPlaceCard key={item.id} item={item} index={index} />
      ))}
    </div>
  );
}