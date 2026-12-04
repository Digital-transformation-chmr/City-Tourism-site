
'use client';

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

        md:h-full
        md:basis-0

        ${
          active
            ? "h-[420px] grow-[5]"
            : "h-20 grow"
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

      {/* ОСНОВНИЙ ГРАДІЄНТ */}
      <div className="
        absolute
        inset-0
        bg-gradient-to-t
        from-[#071A2EEB]
        via-transparent
        to-transparent
      " />

      {/* ГРАДІЄНТ ПРИ АКТИВАЦІЇ */}
      <div
        className={`
          absolute
          inset-0
          bg-gradient-to-t
          from-[#071A2E]
          via-[#071A2E]/70
          to-transparent
          transition-opacity
          duration-500
          ${
            active
              ? "opacity-100"
              : "opacity-0"
          }
        `}
      />

      {/* НОМЕР */}
      <span className="
        absolute
        right-4
        top-3
        z-10
        font-bold
        text-4xl
        italic
        text-white/80
      ">
        {String(index + 1).padStart(2, "0")}
      </span>

      {/* ЗГОРНУТА ПАНЕЛЬ */}
      {/* {!active && (
        <button
          type="button"
          onClick={onActivate}
          onFocus={onActivate}
          aria-label={`Відкрити ${item.title}`}
          className="
            absolute
            inset-0
            z-20
            flex
            cursor-pointer
            items-end
            justify-start
            p-5
            md:items-center
            md:justify-center
          "
        >
          <span className="
            truncate
            font-bold
            text-lg
            text-white
            md:max-h-[380px]
            md:rotate-180
            md:[writing-mode:vertical-rl]
          ">
            {item.title}
          </span>
        </button> 
              )}
        */}


      {/* АКТИВНИЙ КОНТЕНТ */}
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
          transition-all
          ${
            active
              ? "visible translate-y-0 opacity-100 delay-200 duration-500"
              : "invisible translate-y-8 opacity-0 duration-150"
          }
        `}
      >
        {/* ТИП */}
        <span className="
          text-lg
          uppercase
          tracking-widest
          text-[#86b6e8]
        ">
          {item.type}
        </span>

        {/* НАЗВА */}
        <h3 className="
          mt-2
          text-3xl
          font-bold
          text-white
          md:text-4xl
        ">
          {item.title}
        </h3>

        {/* ПІДЗАГОЛОВОК */}
        {item.subtitle && (
          <p className="
            mt-2
            line-clamp-2
            text-lg
            text-white/70
          ">
            {item.subtitle}
          </p>
        )}

        {/* ОПИС */}
        {item.description && (
          <p className="
            mt-5
            max-w-xl
            line-clamp-4
            text-lg
            leading-relaxed
            text-white/90
          ">
            {item.description}
          </p>
        )}

        {/* ДЕТАЛЬНІШЕ */}
        <button
          type="button"
          onClick={() => router.push(`/site/PlacePage/${item.id}`)}
          className="
            mt-6
            flex
            w-fit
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
