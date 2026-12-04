"use client";

import { Playfair_Display } from "next/font/google";
import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Place } from "../Places/placeCard";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const display = Playfair_Display({
  subsets: ["latin", "cyrillic"],
  style: ["normal", "italic"],
  weight: ["400", "500", "600"],
});

gsap.registerPlugin(ScrollTrigger);

interface ArchitectureCardProps {
  item: Place;
  large: boolean;
}

/* ================= КАРТКА ================= */

export function ArchitectureCard({ item, large }: ArchitectureCardProps) {
  return (
    <article
      className={`arch-card group relative overflow-hidden rounded-[26px] bg-black shadow-[0_10px_30px_rgba(30,42,34,0.07)] ${
        large ? "min-h-[420px] md:row-span-2" : "min-h-[300px]"
      }`}
    >
      {item.images?.[0] && (
        <Image
          src={item.images[0]}
          alt={item.title}
          fill
          sizes="(min-width: 768px) 55vw, 100vw"
          className="object-cover transition-transform duration-[800ms] ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:scale-[1.06]"
        />
      )}

      {/* Затемнення і текст, як у шаблоні */}
      <div
        className={`absolute inset-0 flex flex-col justify-end bg-[linear-gradient(0deg,rgba(20,30,24,0.88)_0%,rgba(20,30,24,0.16)_55%,transparent_100%)] text-white ${
          large ? "p-6 md:p-11" : "p-6 md:p-8"
        }`}
      >
        <span className="mb-3 self-start rounded-[20px] border border-white/30 bg-white/15 px-3.5 py-1.5 text-[10px] uppercase tracking-[0.14em] backdrop-blur-sm">
          {item.type}
        </span>
        <h3
          className={`${display.className} mb-2.5 max-w-[430px] font-medium leading-[1.18] ${
            large ? "text-3xl md:text-[40px]" : "text-[27px]"
          }`}
        >
          {item.title}
        </h3>
        {(item.subtitle || item.description) && (
          <p className="line-clamp-2 max-w-[430px] text-[13px] leading-[1.65] text-white/75">
            {item.subtitle || item.description}
          </p>
        )}
      </div>

      {/* Посилання на всю картку */}
      <Link
        href={`/site/PlacePage/${item.id}`}
        aria-label={item.title}
        className="absolute inset-0 z-10 rounded-[26px] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
      />
    </article>
  );
}

/* ================= СЕКЦІЯ ================= */

export default function ArchitectureSection({
  Places,
  number = "04",
}: {
  Places: Place[];
  number?: string;
}) {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (!Places.length) return;

      gsap.fromTo(
        ".arch-card",
        { opacity: 0, y: 50 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.15,
          ease: "power3.out",
          scrollTrigger: { trigger: sectionRef.current, start: "top 75%" },
        }
      );
    },
    { scope: sectionRef, dependencies: [Places], revertOnUpdate: true }
  );

  if (!Places.length) return null;

  return (
    <section
      ref={sectionRef}
      id="architecture"
      className="mx-auto w-full px-5 py-20 sm:px-8 lg:px-12"
    >
      <div className="mb-10 flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
        <div>
          <p
            className="mb-6 flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.24em]"
            style={{ color: "oklch(0.55 0.19 25)" }}
          >
            <span className="h-px w-6 bg-current" />
            {number} / Архітектура
          </p>
          <h2
            className={`${display.className} max-w-2xl text-[38px] font-medium leading-[1.08] tracking-[-0.035em] md:text-6xl`}
            style={{ color: "oklch(0.22 0.05 250)" }}
          >
            Місто, яке{" "}
            <span
              className="font-normal"
              style={{ color: "oklch(0.55 0.19 25)" }}
            >
              варто роздивлятись
            </span>{" "}
            уважно
          </h2>
        </div>
        <p
          className="max-w-sm text-[15px] leading-7"
          style={{ color: "oklch(0.4 0.04 250)" }}
        >
          Від козацьких символів і класичних вулиць до сакральних споруд і
          несподіваних локацій — Черкаси відкриваються через деталі.
        </p>
      </div>

      <div className="grid gap-5 md:auto-rows-[300px] md:grid-cols-[1.25fr_1fr]">
        {Places.map((item, index) => (
          <ArchitectureCard key={item.id} item={item} large={index === 0} />
        ))}
      </div>
    </section>
  );
}