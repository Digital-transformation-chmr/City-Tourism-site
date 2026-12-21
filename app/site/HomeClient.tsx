"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { motion } from "motion/react";

import ArchitectureSection from "../components/UI/architectureSection";
import { HeroSection } from "./heroMain";
import { CategoriesSection } from "../components/UI/category";
import AboutSection from "../components/UI/aboutSection";
import NewsGrid from "../components/News/newsCards";
import PopPlaceGrid, { Place } from "../components/Places/placeCard";

gsap.registerPlugin(ScrollTrigger);

export default function HomeClient() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [architecture, setArchitecture] = useState<Place[]>([]);
  const [news, setNews] = useState<any[]>([]);

  const [placesLoading, setPlacesLoading] = useState(true);
  const [placesError, setPlacesError] = useState<string | null>(null);
  const [architectureError, setArchitectureError] = useState<string | null>(null);

  const mainRef = useRef<HTMLDivElement>(null);
  const heroTextRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);

  // ========================================
  // LOAD FEATURED PLACES
  // ========================================

  useEffect(() => {
    let active = true;

    const loadPlaces = async () => {
      setPlacesLoading(true);
      setPlacesError(null);
      setArchitectureError(null);

      try {
        const [whereRes, arcitectRes] = await Promise.all([
          fetch("/api/where-to-go", { cache: "no-store" }),
          fetch("/api/architect", { cache: "no-store" }),
        ]);

        if (!active) return;

        if (!whereRes.ok) {
          setPlacesError("Не вдалося завантажити популярні місця.");
        } else {
          const whereData = await whereRes.json();
          if (Array.isArray(whereData)) {
            setPlaces(
              whereData
                .map((item: { place?: Place }) => item?.place)
                .filter((p): p is Place => Boolean(p))
            );
          } else {
            setPlacesError("Некоректний формат відповіді для популярних місць.");
          }
        }

        if (!arcitectRes.ok) {
          setArchitectureError("Помилка завантаження архітектури.");
        } else {
          const arcitectData = await arcitectRes.json();
          if (Array.isArray(arcitectData)) {
            setArchitecture(
              arcitectData
                .map((item: { place?: Place }) => item?.place)
                .filter((p): p is Place => Boolean(p))
            );
          } else {
            setArchitectureError("Некоректний формат відповіді для архітектури.");
          }
        }
      } catch (error) {
        if (!active) return;
        console.error("Помилка завантаження місць:", error);
        setPlacesError("Мережева помилка під час завантаження місць.");
        setArchitectureError("Мережева помилка під час завантаження архітектури.");
      } finally {
        if (active) {
          setPlacesLoading(false);
        }
      }
    };

    loadPlaces();

    return () => {
      active = false;
    };
  }, []);

  // ========================================
  // LOAD NEWS
  // ========================================

  useEffect(() => {
    let active = true;

    const loadNews = async () => {
      try {
        const res = await fetch("/api/news", { cache: "no-store" });
        if (!res.ok || !active) return;

        const data = await res.json();
        if (active && Array.isArray(data)) {
          setNews(data);
        }
      } catch (error) {
        if (active) {
          console.error("Помилка завантаження новин:", error);
        }
      }
    };

    loadNews();

    return () => {
      active = false;
    };
  }, []);

  // ========================================
  // GSAP ANIMATIONS
  // ========================================

  useGSAP(
    () => {
      if (heroTextRef.current) {
        gsap.from(heroTextRef.current, {
          y: 60,
          opacity: 0,
          duration: 1.2,
          ease: "power4.out",
        });
      }

      if (triggerRef.current) {
        gsap.fromTo(
          triggerRef.current,
          { x: "-100%", opacity: 0 },
          {
            x: "0%",
            opacity: 1,
            duration: 0.8,
            ease: "power3.out",
            scrollTrigger: {
              trigger: triggerRef.current,
              start: "top 85%",
            },
          }
        );
      }
    },
    { scope: mainRef }
  );

  // ========================================
  // RENDER
  // ========================================

  return (
    <div ref={mainRef} className="overflow-x-hidden pt-10 lg:pt-0">
      {/* ================= HERO ================= */}
      <HeroSection />

      {/* ================= ABOUT ================= */}
      <AboutSection number="01" />

      {/* ================= POPULAR PLACES ================= */}
      <div className="bg-[#f7f4ed] py-20">
        <motion.section
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.35 }}
          variants={{
            hidden: {},
            show: {
              transition: {
                staggerChildren: 0.18,
              },
            },
          }}
          className="relative mx-auto overflow-hidden px-5 sm:px-8 lg:px-12"
        >
          <div className="relative z-10 flex flex-col items-end justify-between gap-8 md:flex-row">
            <div>
              <motion.div
                variants={{
                  hidden: { opacity: 0, y: 15 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.6 } },
                }}
                style={{ color: "oklch(0.55 0.19 25)" }}
                className="mb-6 text-sm font-bold uppercase tracking-[0.2em]"
              >
                02 / Популярні місця
              </motion.div>

              <motion.h2
                variants={{
                  hidden: { opacity: 0, y: 30 },
                  show: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] },
                  },
                }}
                style={{ color: "oklch(0.22 0.05 250)" }}
                className="text-4xl font-bold md:text-5xl"
              >
                Куди піти в{" "}
                <span style={{ color: "oklch(0.55 0.19 25)" }}>перший день</span>
              </motion.h2>
            </div>

            <motion.p
              variants={{
                hidden: { opacity: 0, x: 40 },
                show: { opacity: 1, x: 0, transition: { duration: 0.8 } },
              }}
              style={{ color: "oklch(0.4 0.04 250)" }}
              className="max-w-sm text-[15px] leading-7"
            >
              Топ локацій, які найчастіше радять самі черкащани — від набережної до
              затишних парків.
            </motion.p>
          </div>
        </motion.section>

        {/* ================= POP PLACES GRID ================= */}
        <div className="mx-auto mt-8 px-5 sm:px-8 lg:px-12">
          {placesError && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {placesError}
            </p>
          )}
          {!placesLoading && !placesError && <PopPlaceGrid Places={places} />}
        </div>
      </div>

      {/* ================= ARCHITECTURE ================= */}
      {architectureError ? (
        <div className="bg-[#f7f4ed] px-5 py-10 sm:px-8 lg:px-12">
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {architectureError}
          </p>
        </div>
      ) : (
        <ArchitectureSection Places={architecture} number="03" />
      )}

      {/* ================= EXCURSION ROUTES ================= */}
      <CategoriesSection number="04" />

      {/* ================= NEWS ================= */}
      {news.length > 0 && <NewsGrid items={news} />}

      {/* ================= HELP US ================= */}
      <section className="bg-[#f7f4ed] px-8 py-20 md:px-12">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div>
            <h2
              className="text-3xl font-bold md:text-4xl"
              style={{ color: "oklch(0.22 0.05 250)" }}
            >
              Допоможіть нам стати кращими
            </h2>
            <p
              className="mt-3 max-w-xl text-[15px] leading-7"
              style={{ color: "oklch(0.4 0.04 250)" }}
            >
              Знаєте цікаве місце, помітили помилку або маєте ідею? Напишіть нам, і
              разом зробимо гід Черкасами кращим.
            </p>
          </div>

          <Link
            href="/site/AboutUs"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[oklch(0.55_0.19_25)] px-7 py-4 font-semibold text-white transition-transform duration-300 hover:scale-105"
          >
            Допомогти проєкту →
          </Link>
        </div>
      </section>
    </div>
  );
}