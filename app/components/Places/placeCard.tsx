"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export interface Place {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  images: string[];
  yearBuilt?: number;
  status?: string;
  type: string;
  visiting?: string;
  address?: string;
  lat?: number;
  lng?: number;
  openingHours?: string;
  phone?: string | any;
  website?: string | any;
  tags: string[];
}

export interface PlaceGrid {
  Places: Place[];
}

/* =========================================
   КАРТКА МІСЦЯ
========================================= */

interface PlaceCardProps {
  item: Place;
  index: number;
  active: boolean;
  onActivate: () => void;
}

export function PlaceCard({
  item,
  index,
  active,
  onActivate,
}: PlaceCardProps) {
  const router = useRouter();

  return (
    <article
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") {
          onActivate();
        }
      }}
      onClick={() => {
        if (!active) {
          onActivate();
        }
      }}
      className={`
        gsap-card
        group
        relative
        min-w-0
        overflow-hidden
        rounded-xl
        border
        border-white/10
        bg-black
        text-left
        opacity-0
        will-change-[flex-grow]
        transition-[flex-grow,height]
        duration-700
        ease-[cubic-bezier(0.34,1.3,0.64,1)]
        motion-reduce:transition-none
        ${!active ? "cursor-pointer" : ""}

        md:h-full
        md:basis-0

        ${
          active
            ? "h-[440px] grow-[5]"
            : "h-24 grow"
        }
      `}
    >
      {/* ФОТО */}
      {item.images?.[0] && (
        <Image
          src={item.images[0]}
          alt={item.title}
          fill
          sizes="(min-width: 768px) 60vw, 100vw"
          className={`
            object-cover
            transition-transform
            duration-[1400ms]
            ${active ? "scale-100" : "scale-125"}
          `}
        />
      )}

      {/* ЗАТЕМНЕННЯ ЗАКРИТОЇ КАРТКИ */}
      <div
        className={`
          absolute
          inset-0
          bg-[#040c16]/65
          backdrop-blur-[1px]
          transition-opacity
          duration-500
          ${active ? "pointer-events-none opacity-0" : "opacity-100"}
        `}
      />

{/* ЗАТЕМНЕННЯ ЗАКРИТОЇ КАРТКИ */}
      <div
        className={`
          pointer-events-none
          absolute
          inset-0
          bg-[#040c16]/15
          backdrop-blur-[1px]
          transition-opacity
          duration-500
          ${active ? "opacity-0" : "opacity-100"}
        `}
      />

      {/* ПЛАВНИЙ РАДІАЛЬНИЙ ГРАДІЄНТ ЗЛІВА ЗНИЗУ БЕЗ ОБРІЗАНИХ КРАЇВ */}
      <div
        className={`
          pointer-events-none
          absolute
          bottom-0
          left-0
          h-full
          w-full
          md:w-[90%]
          bg-[radial-gradient(ellipse_at_bottom_left,rgba(7,26,46,0.94)_0%,rgba(7,26,46,0.65)_36%,rgba(7,26,46,0.2)_60%,transparent_75%)]
          transition-opacity
          duration-500
          ease-out
          ${active ? "opacity-100" : "opacity-0"}
        `}
      />
      {/* НОМЕР */}
      <span
        className={`
          pointer-events-none
          absolute
          right-4
          top-3
          z-10
          text-4xl
          font-bold
          italic
          transition-colors
          duration-300
          ${active ? "text-white/80" : "text-white/45"}
        `}
      >
        {String(index + 1).padStart(2, "0")}
      </span>

      {/* ВЕРТИКАЛЬНА НАЗВА У ЗГОРНУТОМУ СТАНІ (ПЛАВНО ЗГАСАЄ ТА ЗМІЩАЄТЬСЯ ВНИЗ-ВЛІВО) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onActivate();
        }}
        onFocus={onActivate}
        tabIndex={active ? -1 : 0}
        aria-label={`Відкрити ${item.title}`}
        className={`
          absolute
          inset-0
          z-20
          flex
          cursor-pointer
          items-center
          justify-start
          px-5
          md:items-end
          md:justify-center
          md:pb-10
          md:px-0
          transition-all
          duration-300
          ${
            active
              ? "pointer-events-none -translate-x-4 translate-y-4 opacity-0"
              : "translate-x-0 translate-y-0 opacity-100"
          }
        `}
      >
        <span
          className="
            max-w-[75%]
            truncate
            text-base
            font-bold
            tracking-wide
            text-white/90
            transition-colors
            group-hover:text-white
            md:max-h-[340px]
            md:max-w-none
            md:text-lg
            md:[writing-mode:vertical-rl]
          "
        >
          {item.title}
        </span>
      </button>

      {/* ПОВНИЙ ГОРИЗОНТАЛЬНИЙ КОНТЕНТ — ВИЇЖДЖАЄ З НИЖНЬОГО ЛІВОГО КРАЮ */}
      <div
        className={`
          absolute
          inset-x-0
          bottom-0
          z-10
          flex
          flex-col
          p-6
          md:p-8
          origin-bottom-left
          transition-all
          ${
            active
              ? "visible translate-x-0 translate-y-0 opacity-100 delay-150 duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              : "pointer-events-none invisible -translate-x-5 translate-y-7 opacity-0 duration-200 ease-in"
          }
        `}
      >
        {/* ТИП */}
        <span className="text-sm font-semibold uppercase tracking-widest text-[#86b6e8] md:text-base">
          {item.type}
        </span>

        {/* НАЗВА (ГОРИЗОНТАЛЬНА) */}
        <h3 className="mt-1.5 text-3xl font-bold text-white md:text-4xl">
          {item.title}
        </h3>

        {/* ПІДЗАГОЛОВОК */}
        {item.subtitle && (
          <p className="mt-2 line-clamp-2 text-base text-white/75 md:text-lg">
            {item.subtitle}
          </p>
        )}

        {/* ОПИС */}
        {item.description && (
          <p className="mt-4 max-w-xl line-clamp-4 text-base leading-relaxed text-white/90 md:text-lg">
            {item.description}
          </p>
        )}

        {/* ДЕТАЛЬНІШЕ */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            router.push(`/site/PlacePage/${item.id}`);
          }}
          className="
            mt-6
            flex
            w-fit
            cursor-pointer
            items-center
            gap-2
            font-medium
            text-[#f28f88]
            transition-all
            duration-300
            hover:gap-4
          "
        >
          Детальніше
          <span>→</span>
        </button>
      </div>
    </article>
  );
}

/* =========================================
   СІТКА МІСЦЬ
========================================= */

export default function PopPlaceGrid({ Places }: PlaceGrid) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  const items = Places.slice(0, 5);

  useEffect(() => {
    if (active >= items.length) {
      setActive(Math.max(0, items.length - 1));
    }
  }, [items.length, active]);

  /* GSAP: ПОЯВА КАРТОК */
  useGSAP(
    () => {
      if (!items.length) return;

      const cards = gsap.utils.toArray(".gsap-card");

      gsap.fromTo(
        cards,
        {
          opacity: 0,
          y: 50,
        },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.15,
          ease: "power3.out",
          force3D: true,
          scrollTrigger: {
            trigger: gridRef.current,
            start: "top 85%",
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

  if (!items.length) return null;

  return (
    <div
      ref={gridRef}
      className="
        flex
        flex-col
        gap-3
        md:h-[520px]
        md:flex-row
        md:gap-2
      "
    >
      {items.map((item, index) => (
        <PlaceCard
          key={item.id}
          item={item}
          index={index}
          active={active === index}
          onActivate={() => setActive(index)}
        />
      ))}
    </div>
  );
}